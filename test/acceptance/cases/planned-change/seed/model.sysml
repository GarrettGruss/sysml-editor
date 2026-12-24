package Meter {
    part def FeeCalculator {
        doc /* Computes the fee of one stay (src/meter.py). */
    }
}
package Reqs {
    requirement <'M-1'> StartedHour {
        doc /* The meter SHALL charge 2.50 EUR for every started hour. */
    }
    requirement <'M-2'> FreeShortStay {
        doc /* The meter SHALL charge nothing for a stay of up to 10 minutes. */
    }
    requirement <'M-3'> RefuseNegative {
        doc /* The meter SHALL refuse a negative duration with an error. */
    }
    satisfy StartedHour by Meter::FeeCalculator;
    satisfy FreeShortStay by Meter::FeeCalculator;
    satisfy RefuseNegative by Meter::FeeCalculator;
}
