package app.cadence.athlete;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Home screen widget: today's habits as tick boxes. Tapping a row ticks it without opening the app. */
public class HabitWidget extends AppWidgetProvider {
    static final String ACTION_TOGGLE = "app.cadence.athlete.TOGGLE_HABIT";
    private static final int MAX_ROWS = 5;
    private static final int[] ROWS = { R.id.row0, R.id.row1, R.id.row2, R.id.row3, R.id.row4 };
    private static final int[] CHECKS = { R.id.check0, R.id.check1, R.id.check2, R.id.check3, R.id.check4 };
    private static final int[] TITLES = { R.id.title0, R.id.title1, R.id.title2, R.id.title3, R.id.title4 };

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        render(context, manager, ids);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_TOGGLE.equals(intent.getAction())) {
            String id = intent.getStringExtra("id");
            if (id != null) HabitStore.toggle(context, id);
            refreshAll(context);
        }
    }

    /** Redraw every Cadence widget on the home screen. */
    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, HabitWidget.class));
        if (ids.length > 0) render(context, manager, ids);
    }

    private static void render(Context context, AppWidgetManager manager, int[] ids) {
        JSONArray list = HabitStore.habits(context);
        int total = list.length();
        int done = total - HabitStore.left(list);

        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_habits);
        PendingIntent open = openApp(context);
        v.setOnClickPendingIntent(R.id.header, open);
        v.setOnClickPendingIntent(R.id.empty, open);

        if (total == 0) {
            v.setTextViewText(R.id.count, "");
            v.setViewVisibility(R.id.empty, View.VISIBLE);
        } else {
            v.setViewVisibility(R.id.empty, View.GONE);
            v.setTextViewText(R.id.count, done == total
                ? context.getString(R.string.widget_all_done)
                : context.getString(R.string.widget_count, done, total));
        }

        for (int i = 0; i < MAX_ROWS; i++) {
            JSONObject h = i < total ? list.optJSONObject(i) : null;
            if (h == null) {
                v.setViewVisibility(ROWS[i], View.GONE);
                continue;
            }
            boolean ticked = h.optBoolean("done");
            v.setViewVisibility(ROWS[i], View.VISIBLE);
            v.setTextViewText(TITLES[i], h.optString("title"));
            v.setTextColor(TITLES[i], context.getColor(ticked ? R.color.widget_ink_3 : R.color.widget_ink));
            v.setImageViewResource(CHECKS[i], ticked ? R.drawable.widget_check_on : R.drawable.widget_check_off);
            v.setContentDescription(ROWS[i], context.getString(ticked ? R.string.widget_untick : R.string.widget_tick, h.optString("title")));

            Intent toggle = new Intent(context, HabitWidget.class)
                .setAction(ACTION_TOGGLE)
                .setData(Uri.parse("cadence://habit/" + i))
                .putExtra("id", h.optString("id"));
            v.setOnClickPendingIntent(ROWS[i], PendingIntent.getBroadcast(context, 100 + i, toggle,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        v.setViewVisibility(R.id.more, total > MAX_ROWS ? View.VISIBLE : View.GONE);
        if (total > MAX_ROWS) v.setTextViewText(R.id.more, context.getString(R.string.widget_more, total - MAX_ROWS));
        v.setOnClickPendingIntent(R.id.more, open);

        for (int id : ids) manager.updateAppWidget(id, v);
    }

    static PendingIntent openApp(Context context) {
        Intent launch = new Intent(context, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, 1, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
