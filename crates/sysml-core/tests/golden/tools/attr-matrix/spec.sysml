// Source of the attribute-column golden of sysml_read_verification_matrix: requirements typed by
// NasaSE::NasaRequirement (resources/nasa-se/NasaSE.sysml), one by a specialization with defaults.
package Spec {
  requirement def FlightRequirement :> NasaSE::NasaRequirement {
    attribute :>> facility = "Pad 39"; // default for flight
    attribute margin : ScalarValues::Real = 1.5 [1];
    attribute turns : ScalarValues::Integer default 3;
    attribute tag : ScalarValues::String default = "t";
  }
  requirement <'R1'> dispatchTime : NasaSE::NasaRequirement {
    attribute :>> successCriteria = "95% in \"60\" s, | piped";
    attribute :>> phase = NasaSE::VerificationPhase::qualification;
    attribute :>> acceptanceRequirement = true;
  }
  requirement <'R2'> boot : FlightRequirement {
    attribute :>> successCriteria = "boots";
  }
  requirement <'R3'> plain;
}
