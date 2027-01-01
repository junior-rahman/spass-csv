package com.jrrahman.passtocsv

import android.app.Activity
import com.google.android.gms.tasks.Task
import com.google.android.play.agesignals.AgeSignalsAccessRequest
import com.google.android.play.agesignals.AgeSignalsManager
import com.google.android.play.agesignals.AgeSignalsRequest
import com.google.android.play.agesignals.ApplicableAgeFeaturesRequest
import com.google.android.play.agesignals.model.AgeSignalsStatus
import com.google.android.play.agesignals.model.ApplicableAgeFeature
import java.util.concurrent.Executor

/**
 * Some places ask an app to get the person's age group from the app store when it is first opened.
 * This asks Google Play (Play Age Signals), in the background, and only where Play says sharing is mandatory:
 * anywhere else the question isn't needed, and Play could put its own sharing prompt on the screen.
 *
 * Nothing in Spcc depends on the answer. The age group is never shown, stored, logged or sent; the phone only
 * remembers that Play answered, so it isn't asked again. Without an answer (an error, no internet, an old or
 * missing Play Store, not shared, not verified) the app goes on as usual and asks the next time it is opened.
 */
class AgeCheck(
    private val play: AgeSignalsManager,
    private val executor: Executor,
    private val alreadyAnswered: () -> Boolean,
    private val noteAnswered: () -> Unit,
) {
    fun run(activity: Activity) {
        quietly {
            if (alreadyAnswered()) return
            play.getApplicableAgeFeatures(ApplicableAgeFeaturesRequest.builder().build()).then { applicable ->
                if (ApplicableAgeFeature.MANDATORY_SHARING in applicable.features()) askAccess(activity)
            }
        }
    }

    private fun askAccess(activity: Activity) {
        if (activity.isFinishing || activity.isDestroyed) return
        play.requestAgeSignalsAccess(AgeSignalsAccessRequest.builder().setActivity(activity).build()).then { access ->
            if (access.ageSignalsStatus() == AgeSignalsStatus.SHARED) askAgeGroup()
        }
    }

    private fun askAgeGroup() {
        play.checkAgeSignals(AgeSignalsRequest.builder().build()).then { signals ->
            if (signals.ageLower() != null) noteAnswered()
        }
    }

    /** Failures need no listener: no answer means nothing happens. */
    private fun <T> Task<T>.then(step: (T) -> Unit) {
        addOnSuccessListener(executor) { quietly { step(it) } }
    }

    /** This check must never stop or crash the app, whatever the Play library throws. */
    private inline fun quietly(block: () -> Unit) {
        try { block() } catch (_: Exception) { }
    }
}
