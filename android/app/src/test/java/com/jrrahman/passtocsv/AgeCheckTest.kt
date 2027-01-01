package com.jrrahman.passtocsv

import android.app.Activity
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.TaskCompletionSource
import com.google.android.play.agesignals.AgeSignalsAccessRequest
import com.google.android.play.agesignals.AgeSignalsAccessResult
import com.google.android.play.agesignals.AgeSignalsException
import com.google.android.play.agesignals.AgeSignalsManager
import com.google.android.play.agesignals.AgeSignalsRequest
import com.google.android.play.agesignals.AgeSignalsResult
import com.google.android.play.agesignals.ApplicableAgeFeaturesRequest
import com.google.android.play.agesignals.ApplicableAgeFeaturesResult
import com.google.android.play.agesignals.model.AgeRangeSource
import com.google.android.play.agesignals.model.AgeSignalsErrorCode
import com.google.android.play.agesignals.model.AgeSignalsStatus
import com.google.android.play.agesignals.model.ApplicableAgeFeature
import com.google.android.play.agesignals.testing.FakeAgeSignalsManager
import kotlin.system.exitProcess

/**
 * Checks for [AgeCheck] against Google's own FakeAgeSignalsManager. Run: gradle -p android ageCheckTest
 * Plain Kotlin with a main(), so the app needs no test library.
 */

/** Google's fake, plus a list of which questions the app asked. */
private class Play(private val fake: FakeAgeSignalsManager = FakeAgeSignalsManager()) : AgeSignalsManager {
    val asked = mutableListOf<String>()

    override fun getApplicableAgeFeatures(request: ApplicableAgeFeaturesRequest): Task<ApplicableAgeFeaturesResult> {
        asked += "applies?"
        return fake.getApplicableAgeFeatures(request)
    }

    override fun requestAgeSignalsAccess(request: AgeSignalsAccessRequest): Task<AgeSignalsAccessResult> {
        asked += "access?"
        return fake.requestAgeSignalsAccess(request)
    }

    override fun checkAgeSignals(request: AgeSignalsRequest): Task<AgeSignalsResult> {
        asked += "age?"
        return fake.checkAgeSignals(request)
    }

    fun applies(vararg features: Int) = apply {
        fake.setNextApplicableAgeFeaturesResult(ApplicableAgeFeaturesResult.builder().setFeatures(features.toSet()).build())
    }

    fun access(status: Int) = apply {
        fake.setNextAgeSignalsAccessResult(AgeSignalsAccessResult.builder().setAgeSignalsStatus(status).build())
    }

    fun age(lower: Int?, upper: Int?, source: Int = AgeRangeSource.TIER_A) = apply {
        val result = AgeSignalsResult.builder()
        if (lower != null) result.setAgeRangeSource(source).setAgeLower(lower)
        if (upper != null) result.setAgeUpper(upper)
        fake.setNextAgeSignalsResult(result.build())
    }

    fun appliesFails(code: Int) = apply { fake.setNextApplicableAgeFeaturesException(AgeSignalsException(code)) }
    fun accessFails(code: Int) = apply { fake.setNextRequestAgeSignalsAccessException(AgeSignalsException(code)) }
    fun ageFails(code: Int) = apply { fake.setNextAgeSignalsException(AgeSignalsException(code)) }
}

private class Screen(private val closing: Boolean = false) : Activity() {
    var closedByAgeCheck = false
    override fun isFinishing() = closing
    override fun isDestroyed() = closing
    override fun finish() { closedByAgeCheck = true }
}

/** One phone: what it remembers lasts from one opening of the app to the next. */
private class Phone(var answered: Boolean = false) {
    val screen = Screen()
    fun open(play: AgeSignalsManager, on: Activity = screen) {
        val later = ArrayDeque<Runnable>() // answers arrive after run() has returned, as on a phone
        AgeCheck(play, { later += it }, { answered }, { answered = true }).run(on)
        while (later.isNotEmpty()) later.removeFirst().run()
    }
}

private val ERROR_CODES = listOf(
    AgeSignalsErrorCode.API_NOT_AVAILABLE,
    AgeSignalsErrorCode.PLAY_STORE_NOT_FOUND,
    AgeSignalsErrorCode.NETWORK_ERROR,
    AgeSignalsErrorCode.PLAY_SERVICES_NOT_FOUND,
    AgeSignalsErrorCode.CANNOT_BIND_TO_SERVICE,
    AgeSignalsErrorCode.PLAY_STORE_VERSION_OUTDATED,
    AgeSignalsErrorCode.PLAY_SERVICES_VERSION_OUTDATED,
    AgeSignalsErrorCode.CLIENT_TRANSIENT_ERROR,
    AgeSignalsErrorCode.APP_NOT_OWNED,
    AgeSignalsErrorCode.SDK_VERSION_OUTDATED,
    AgeSignalsErrorCode.DEVICE_NOT_SUPPORTED,
    AgeSignalsErrorCode.INTERNAL_ERROR,
)

private val MANDATORY = ApplicableAgeFeature.MANDATORY_SHARING
private val ALL = listOf("applies?", "access?", "age?")

private fun same(expected: Any?, actual: Any?, what: String = "") =
    check(expected == actual) { "$what expected <$expected> but was <$actual>" }

private val TESTS: List<Pair<String, () -> Unit>> = listOf(
    "an adult's answer is noted as answered" to {
        val phone = Phone()
        val play = Play().applies(MANDATORY).access(AgeSignalsStatus.SHARED).age(18, null)
        phone.open(play)
        same(ALL, play.asked)
        same(true, phone.answered)
    },
    "an answered phone is never asked about again" to {
        val play = Play().applies(MANDATORY).access(AgeSignalsStatus.SHARED).age(18, null)
        Phone(answered = true).open(play)
        same(emptyList<String>(), play.asked)
    },
    "an under-18 answer is noted the same way and closes nothing" to {
        for ((lower, upper) in listOf(0 to 12, 13 to 15, 16 to 17)) {
            val phone = Phone()
            phone.open(Play().applies(MANDATORY).access(AgeSignalsStatus.SHARED).age(lower, upper, AgeRangeSource.TIER_B))
            same(true, phone.answered, "$lower-$upper")
            same(false, phone.screen.closedByAgeCheck, "$lower-$upper")
        }
    },
    "where no law makes sharing mandatory, the age is not asked for" to {
        val phone = Phone()
        val play = Play().applies().access(AgeSignalsStatus.SHARED).age(18, null)
        phone.open(play)
        same(listOf("applies?"), play.asked)
        same(false, phone.answered)
    },
    "not shared or not verified: no age question, nothing noted" to {
        for (status in listOf(AgeSignalsStatus.NOT_SHARED, AgeSignalsStatus.VERIFICATION_REQUIRED, AgeSignalsStatus.UNSPECIFIED)) {
            val phone = Phone()
            val play = Play().applies(MANDATORY).access(status).age(18, null)
            phone.open(play)
            same(listOf("applies?", "access?"), play.asked, "status $status")
            same(false, phone.answered, "status $status")
        }
    },
    "an answer without an age is no answer" to {
        val phone = Phone()
        phone.open(Play().applies(MANDATORY).access(AgeSignalsStatus.SHARED).age(null, null))
        same(false, phone.answered)
    },
    "every Google error at every step leaves the app alone (no internet, old Play Store, no Play Store)" to {
        for (code in ERROR_CODES) {
            val first = Phone()
            val play = Play().appliesFails(code)
            first.open(play)
            same(listOf("applies?"), play.asked, "code $code")
            same(false, first.answered, "code $code")

            val second = Phone()
            second.open(Play().applies(MANDATORY).accessFails(code).age(18, null))
            same(false, second.answered, "code $code")

            val third = Phone()
            third.open(Play().applies(MANDATORY).access(AgeSignalsStatus.SHARED).ageFails(code))
            same(false, third.answered, "code $code")
            same(false, third.screen.closedByAgeCheck, "code $code")
        }
    },
    "no answer on one opening: asked again on the next" to {
        val phone = Phone()
        phone.open(Play().appliesFails(AgeSignalsErrorCode.NETWORK_ERROR))
        same(false, phone.answered)
        phone.open(Play().applies(MANDATORY).access(AgeSignalsStatus.SHARED).age(18, null))
        same(true, phone.answered)
    },
    "a Google library that throws does not reach the app" to {
        for (broken in listOf("applies?", "access?", "age?")) {
            val phone = Phone()
            val play = Play().applies(MANDATORY).access(AgeSignalsStatus.SHARED).age(18, null)
            phone.open(object : AgeSignalsManager {
                private fun at(step: String) { if (step == broken) throw IllegalStateException("broken at $step") }
                override fun getApplicableAgeFeatures(request: ApplicableAgeFeaturesRequest) = play.also { at("applies?") }.getApplicableAgeFeatures(request)
                override fun requestAgeSignalsAccess(request: AgeSignalsAccessRequest) = play.also { at("access?") }.requestAgeSignalsAccess(request)
                override fun checkAgeSignals(request: AgeSignalsRequest) = play.also { at("age?") }.checkAgeSignals(request)
            })
            same(false, phone.answered, broken)
        }
    },
    "a silent Play Store does not hold up the app" to {
        val phone = Phone()
        val silent = TaskCompletionSource<ApplicableAgeFeaturesResult>()
        val play = Play()
        phone.open(object : AgeSignalsManager by play {
            override fun getApplicableAgeFeatures(request: ApplicableAgeFeaturesRequest) = silent.task
        })
        same(emptyList<String>(), play.asked)
        same(false, phone.answered)
    },
    "a closed app is not used to ask" to {
        val play = Play().applies(MANDATORY).access(AgeSignalsStatus.SHARED).age(18, null)
        Phone().open(play, on = Screen(closing = true))
        same(listOf("applies?"), play.asked)
    },
)

fun main() {
    var failed = 0
    for ((name, test) in TESTS) {
        val error = runCatching(test).exceptionOrNull()
        println((if (error == null) "ok    " else "FAIL  ") + name + (error?.let { ": $it" } ?: ""))
        if (error != null) failed += 1
    }
    println("${TESTS.size - failed} of ${TESTS.size} age checks passed")
    if (failed > 0) exitProcess(1)
}
