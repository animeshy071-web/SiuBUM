package com.animesh.siubum;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Reads the phone's hardware step counter (Sensor.TYPE_STEP_COUNTER).
 *
 * That sensor lives on a low-power chip and keeps counting even when this app
 * is closed, so no background service is needed. It reports total steps since
 * the last reboot; we keep a per-day baseline in SharedPreferences to turn that
 * into "steps today".
 *
 * Limitation: if the app is not opened on a given day before midnight, steps
 * walked late yesterday after the last reading are credited to today.
 */
@CapacitorPlugin(
    name = "StepCounter",
    permissions = {
        @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION })
    }
)
public class StepCounterPlugin extends Plugin implements SensorEventListener {

    private static final String PREFS = "siu_steps";
    private SensorManager sensorManager;
    private Sensor stepSensor;
    private boolean listening = false;

    @Override
    public void load() {
        sensorManager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            stepSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        }
    }

    private static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    private boolean hasPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return true; // not a runtime permission before Android 10
        return getPermissionState("activity") == PermissionState.GRANTED;
    }

    /** Turns a raw since-boot reading into steps for today, updating the stored baseline. */
    private synchronized long todayFromTotal(long total) {
        SharedPreferences p = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String day = p.getString("day", null);
        long base = p.getLong("base", total);
        long last = p.getLong("last", total);
        String now = today();

        if (day == null) {
            base = total;                       // first ever reading: start from zero
        } else if (!now.equals(day)) {
            base = (total >= last) ? last : 0;  // new day; 0 if the phone rebooted overnight
        } else if (total < last) {
            long soFar = last - base;           // rebooted today: counter restarted from 0
            base = -soFar;
        }

        p.edit().putString("day", now).putLong("base", base).putLong("last", total).apply();
        return Math.max(0, total - base);
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("available", stepSensor != null);
        ret.put("granted", hasPermission());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (hasPermission()) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("activity", call, "permissionCallback");
    }

    @PermissionCallback
    private void permissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", hasPermission());
        call.resolve(ret);
    }

    /** Starts listening while the app is open; emits "steps" events with { today }. */
    @PluginMethod
    public void start(PluginCall call) {
        if (stepSensor == null) {
            call.reject("NO_SENSOR");
            return;
        }
        if (!hasPermission()) {
            call.reject("NO_PERMISSION");
            return;
        }
        if (!listening) {
            // SENSOR_DELAY_NORMAL + batching keeps this cheap; the chip does the counting.
            listening = sensorManager.registerListener(this, stepSensor, SensorManager.SENSOR_DELAY_NORMAL, 5_000_000);
        }
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopListening();
        call.resolve();
    }

    private void stopListening() {
        if (listening && sensorManager != null) {
            sensorManager.unregisterListener(this);
            listening = false;
        }
    }

    @Override
    protected void handleOnPause() {
        stopListening(); // nothing runs while the app is in the background
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        long total = (long) event.values[0];
        JSObject data = new JSObject();
        data.put("today", todayFromTotal(total));
        notifyListeners("steps", data);
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) { }
}
