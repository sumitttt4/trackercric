package app.cadence.athlete;

import android.content.Context;
import android.content.SharedPreferences;
import java.time.LocalDate;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Today's daily habits as the home screen widget and the evening reminder see them.
 * The app writes the list (sync); ticks made outside the app are kept in a queue (pending)
 * until the app opens and takes them.
 */
final class HabitStore {
    private static final String PREFS = "cadence_habits";

    private HabitStore() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static String today() {
        return LocalDate.now().toString();
    }

    /** [{id, title, done}] for today. A new day starts with nothing ticked. */
    static synchronized JSONArray habits(Context c) {
        SharedPreferences p = prefs(c);
        JSONArray list = parse(p.getString("habits", "[]"));
        if (!today().equals(p.getString("date", ""))) {
            for (int i = 0; i < list.length(); i++) {
                JSONObject h = list.optJSONObject(i);
                if (h != null) put(h, "done", false);
            }
            p.edit().putString("date", today()).putString("habits", list.toString()).apply();
        }
        return list;
    }

    static String evening(Context c) {
        return prefs(c).getString("evening", null);
    }

    static int left(JSONArray list) {
        int n = 0;
        for (int i = 0; i < list.length(); i++) {
            JSONObject h = list.optJSONObject(i);
            if (h != null && !h.optBoolean("done")) n++;
        }
        return n;
    }

    /** From the app: today's list and the evening reminder time ("HH:MM" or null). */
    static synchronized void sync(Context c, String date, String habitsJson, String evening) {
        JSONArray list = parse(habitsJson);
        // Ticks made on the widget that the app hasn't taken yet still count.
        JSONArray pending = parse(prefs(c).getString("pending", "[]"));
        for (int i = 0; i < pending.length(); i++) {
            JSONObject t = pending.optJSONObject(i);
            if (t == null || !date.equals(t.optString("date"))) continue;
            JSONObject h = find(list, t.optString("id"));
            if (h != null) put(h, "done", t.optBoolean("done"));
        }
        SharedPreferences.Editor e = prefs(c).edit().putString("date", date).putString("habits", list.toString());
        if (evening == null) e.remove("evening"); else e.putString("evening", evening);
        e.apply();
    }

    /** Tick or untick one habit for today. Returns the new state. */
    static synchronized boolean toggle(Context c, String id) {
        JSONArray list = habits(c);
        JSONObject h = find(list, id);
        if (h == null) return false;
        boolean next = !h.optBoolean("done");
        put(h, "done", next);
        save(c, list, id, next);
        return next;
    }

    /** Tick every habit that is still open today. */
    static synchronized void tickAll(Context c) {
        JSONArray list = habits(c);
        for (int i = 0; i < list.length(); i++) {
            JSONObject h = list.optJSONObject(i);
            if (h == null || h.optBoolean("done")) continue;
            put(h, "done", true);
            save(c, list, h.optString("id"), true);
        }
    }

    /** For the app: ticks made outside it, oldest first. The queue is emptied. */
    static synchronized String takePending(Context c) {
        String out = prefs(c).getString("pending", "[]");
        prefs(c).edit().putString("pending", "[]").apply();
        return out;
    }

    private static void save(Context c, JSONArray list, String id, boolean done) {
        JSONArray pending = parse(prefs(c).getString("pending", "[]"));
        JSONObject t = new JSONObject();
        put(t, "date", today());
        put(t, "id", id);
        put(t, "done", done);
        pending.put(t);
        prefs(c).edit().putString("habits", list.toString()).putString("pending", pending.toString()).apply();
    }

    private static JSONObject find(JSONArray list, String id) {
        for (int i = 0; i < list.length(); i++) {
            JSONObject h = list.optJSONObject(i);
            if (h != null && id.equals(h.optString("id"))) return h;
        }
        return null;
    }

    private static JSONArray parse(String s) {
        try {
            return new JSONArray(s == null ? "[]" : s);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    private static void put(JSONObject o, String k, Object v) {
        try {
            o.put(k, v);
        } catch (JSONException ignored) {
            // Keys are fixed strings; put only throws for a null key.
        }
    }
}
