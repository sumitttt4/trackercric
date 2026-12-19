package app.cadence.athlete;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

/** Bridge between the app's screens and the widget / evening reminder. */
@CapacitorPlugin(name = "CadenceWidget")
public class CadenceWidgetPlugin extends Plugin {

    @PluginMethod
    public void sync(PluginCall call) {
        String date = call.getString("date", HabitStore.today());
        JSArray habits = call.getArray("habits", new JSArray());
        String evening = call.getString("evening");
        HabitStore.sync(getContext(), date, habits.toString(), evening);
        HabitWidget.refreshAll(getContext());
        EveningReminder.schedule(getContext());
        call.resolve();
    }

    @PluginMethod
    public void takePending(PluginCall call) {
        JSObject out = new JSObject();
        try {
            out.put("items", new JSArray(HabitStore.takePending(getContext())));
        } catch (JSONException e) {
            out.put("items", new JSArray());
        }
        call.resolve(out);
    }
}
