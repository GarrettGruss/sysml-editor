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
  // Roll-up (#781): a parent with no satisfaction of its own shows its children's; `:>> status = v;`
  // fills the attribute column, headed "status (attribute)" beside the fixed Status column.
  requirement def Sp { attribute status : ScalarValues::String; }
  part def Impl;
  part impl : Impl;
  requirement <'C'> cap {
    requirement <'C1'> one : Sp { :>> status = "done"; requirement <'C1.1'> crit : Sp { :>> status = "todo"; } }
    requirement <'C2'> two : Sp { :>> status = "open"; }
    requirement <'C3'> three { requirement <'C3.1'> deep; }
  }
  satisfy cap::one by impl;
  satisfy cap::three::deep by impl;
}
