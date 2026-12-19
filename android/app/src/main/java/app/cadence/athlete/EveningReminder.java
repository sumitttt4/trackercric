package app.cadence.athlete;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.app.NotificationCompat;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The evening "tick off today" reminder, with All done and Skipped buttons so it can be
 * answered from the notification. It stays quiet when every habit is already ticked.
 */
public class EveningReminder extends BroadcastReceiver {
    static final String ACTION_FIRE = "app.cadence.athlete.EVENING_FIRE";
    static final String ACTION_DONE = "app.cadence.athlete.EVENING_DONE";
    static final String ACTION_SKIP = "app.cadence.athlete.EVENING_SKIP";
    private static final String CHANNEL = "cadence_evening";
    private static final int NOTIFICATION_ID = 7002;

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (ACTION_FIRE.equals(action)) {
            show(context);
            schedule(context);
        } else if (ACTION_DONE.equals(action)) {
            HabitStore.tickAll(context);
            HabitWidget.refreshAll(context);
            confirm(context);
        } else if (ACTION_SKIP.equals(action)) {
            manager(context).cancel(NOTIFICATION_ID);
        }
    }

    /** Set (or clear) the alarm for the next evening reminder. */
    static void schedule(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent fire = PendingIntent.getBroadcast(context, 0,
            new Intent(context, EveningReminder.class).setAction(ACTION_FIRE),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        alarms.cancel(fire);
        String at = HabitStore.evening(context);
        if (at == null) return;
        LocalTime time;
        try {
            time = LocalTime.parse(at);
        } catch (RuntimeException e) {
            return;
        }
        LocalDateTime next = LocalDateTime.now().with(time).withSecond(0).withNano(0);
        if (!next.isAfter(LocalDateTime.now())) next = next.plusDays(1);
        long when = next.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, fire);
    }

    private static void show(Context context) {
        JSONArray list = HabitStore.habits(context);
        int left = HabitStore.left(list);
        if (list.length() == 0 || left == 0) return;

        StringBuilder names = new StringBuilder();
        for (int i = 0; i < list.length(); i++) {
            JSONObject h = list.optJSONObject(i);
            if (h == null || h.optBoolean("done")) continue;
            if (names.length() > 0) names.append(", ");
            names.append(h.optString("title"));
        }
        String title = context.getResources().getQuantityString(R.plurals.evening_title, left, left);

        Notification n = new NotificationCompat.Builder(context, channel(context))
            .setSmallIcon(R.drawable.ic_stat_cadence)
            .setColor(context.getColor(R.color.widget_accent))
            .setContentTitle(title)
            .setContentText(names)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(names))
            .setContentIntent(HabitWidget.openApp(context))
            .setAutoCancel(true)
            .addAction(0, context.getString(R.string.evening_done), action(context, ACTION_DONE, 1))
            .addAction(0, context.getString(R.string.evening_skip), action(context, ACTION_SKIP, 2))
            .build();
        notify(context, n);
    }

    private static void confirm(Context context) {
        Notification n = new NotificationCompat.Builder(context, channel(context))
            .setSmallIcon(R.drawable.ic_stat_cadence)
            .setColor(context.getColor(R.color.widget_accent))
            .setContentTitle(context.getString(R.string.evening_confirm))
            .setContentIntent(HabitWidget.openApp(context))
            .setAutoCancel(true)
            .setSilent(true)
            .setTimeoutAfter(4000)
            .build();
        notify(context, n);
    }

    private static PendingIntent action(Context context, String action, int code) {
        return PendingIntent.getBroadcast(context, code, new Intent(context, EveningReminder.class).setAction(action),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static NotificationManager manager(Context context) {
        return context.getSystemService(NotificationManager.class);
    }

    private static String channel(Context context) {
        NotificationChannel ch = new NotificationChannel(CHANNEL, context.getString(R.string.evening_channel), NotificationManager.IMPORTANCE_DEFAULT);
        manager(context).createNotificationChannel(ch);
        return CHANNEL;
    }

    private static void notify(Context context, Notification n) {
        try {
            manager(context).notify(NOTIFICATION_ID, n);
        } catch (SecurityException ignored) {
            // Notifications are turned off for Cadence; nothing to show.
        }
    }
}
