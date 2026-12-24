package Meter {
    part def FeeCalculator {
        doc /* Computes the fee of one stay (src/meter.py). */
    }
}
package Reqs {
    private import ModelingMetadata::*;
    private import VerificationCases::*;
    private import Physical::*;

    requirement <'M-1'> StartedHour {
        doc /* The meter SHALL charge 2.50 EUR for every started hour, up to the daily maximum of M-4. */
        @StatusInfo { status = StatusKind::done; }
        @Rationale { text = "The daily maximum (D1) now limits the hourly charge."; }
        verification <'M-1.1'> OneStartedHour {
            doc /* WHEN a stay lasts 61 minutes THEN the fee is 5.00 EUR */
            @StatusInfo { status = StatusKind::done; }
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/test_meter.py"; symbol = "test_started_hour_is_charged"; 'language' = "python"; }
            objective {
                verify StartedHour;
            }
        }
        verification <'M-1.2'> JustBelowMaximum {
            doc /* WHEN a stay lasts 7 hours THEN the fee is 17.50 EUR */
            @StatusInfo { status = StatusKind::done; }
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/test_meter.py"; symbol = "test_just_below_maximum"; 'language' = "python"; }
            objective {
                verify StartedHour;
            }
        }
    }
    requirement <'M-2'> FreeShortStay {
        doc /* The meter SHALL charge nothing for a stay of up to 15 minutes. */
        @StatusInfo { status = StatusKind::done; }
        @Rationale { text = "Drivers asked for 15 free minutes instead of 10."; }
        verification <'M-2.1'> LastFreeMinute {
            doc /* WHEN a stay lasts 15 minutes THEN the fee is 0.00 EUR */
            @StatusInfo { status = StatusKind::done; }
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/test_meter.py"; symbol = "test_short_stay_is_free"; 'language' = "python"; }
            objective {
                verify FreeShortStay;
            }
        }
        verification <'M-2.2'> FirstChargedMinute {
            doc /* WHEN a stay lasts 16 minutes THEN the fee is 2.50 EUR */
            @StatusInfo { status = StatusKind::done; }
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/test_meter.py"; symbol = "test_first_charged_minute"; 'language' = "python"; }
            objective {
                verify FreeShortStay;
            }
        }
    }
    requirement <'M-3'> RefuseNegative {
        doc /* The meter SHALL refuse a negative duration with an error. */
    }
    requirement <'M-4'> DailyMaximum {
        doc /* The meter SHALL charge at most 18.00 EUR for each period of 24 hours counted from arrival. */
        @StatusInfo { status = StatusKind::done; }
        @Rationale { text = "Long stays were too expensive for drivers (D1)."; }
        verification <'M-4.1'> CapApplies {
            doc /* WHEN a stay lasts 8 hours THEN the fee is 18.00 EUR and not 20.00 EUR */
            @StatusInfo { status = StatusKind::done; }
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/test_meter.py"; symbol = "test_daily_maximum_applies"; 'language' = "python"; }
            objective {
                verify DailyMaximum;
            }
        }
        verification <'M-4.2'> FullDay {
            doc /* WHEN a stay lasts exactly 24 hours THEN the fee is 18.00 EUR */
            @StatusInfo { status = StatusKind::done; }
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/test_meter.py"; symbol = "test_full_day_costs_the_maximum"; 'language' = "python"; }
            objective {
                verify DailyMaximum;
            }
        }
    }
    requirement <'M-5'> LongStay {
        doc /* The meter SHALL charge a stay of more than 24 hours as the sum of its consecutive 24-hour periods, the last one by started hours. */
        @StatusInfo { status = StatusKind::done; }
        @Rationale { text = "Each further day is capped like the first, so long stays grow by at most 18.00 EUR a day (D1)."; }
        verification <'M-5.1'> TwoDays {
            doc /* WHEN a stay lasts 48 hours THEN the fee is 36.00 EUR */
            @StatusInfo { status = StatusKind::done; }
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/test_meter.py"; symbol = "test_two_days"; 'language' = "python"; }
            objective {
                verify LongStay;
            }
        }
        verification <'M-5.2'> StartedRemainder {
            doc /* WHEN a stay lasts 24 hours and 1 minute THEN the fee is 20.50 EUR */
            @StatusInfo { status = StatusKind::done; }
            @VerificationMethod { kind = VerificationMethodKind::test; }
            @CodeRef { path = "tests/test_meter.py"; symbol = "test_started_remainder_after_a_day"; 'language' = "python"; }
            objective {
                verify LongStay;
            }
        }
    }
    comment retired /* M-6 PassHolderFree (with M-6.1, M-6.2): dropped, pass holders use a separate gate without a meter */
    satisfy StartedHour by Meter::FeeCalculator;
    satisfy FreeShortStay by Meter::FeeCalculator;
    satisfy RefuseNegative by Meter::FeeCalculator;
    satisfy DailyMaximum by Meter::FeeCalculator;
    satisfy LongStay by Meter::FeeCalculator;
}
