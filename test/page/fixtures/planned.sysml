package Spec {
    private import ScalarValues::*;
    item def Artifact { attribute path : String; attribute role : String; }
    requirement def Planned { attribute risk : String; }
    requirement def Nasa { attribute successCriteria : String; attribute facility : String = "Pad 39"; attribute phase : String; attribute level : String; attribute owner : String; }
    package Calls {
        doc /* Requirements for calls. */
        requirement <'C1'> Alpha : Planned {
            doc /* The system shall answer each call in 5 s (TBR). */
            @StatusInfo { status = StatusKind::open; }
            @Rationale { text = "The text changes: callers hang up after 5 s."; }
            @Issue { text = "Who approves the new limit?"; }
            attribute :>> risk = "high";
            verification <'C1.1'> OnlyAlpha {
                doc /* WHEN a call comes in THEN it is answered in 5 s */
                @Rationale { text = "No test yet."; }
                objective { verify Alpha; }
            }
            requirement <'C1.2'> Child { doc /* The answer shall name the centre. */ }
            requirement <'C1.3'> Built {
                doc /* The answer shall be recorded. */
                @StatusInfo { status = StatusKind::done; }
            }
        }
        requirement <'C2'> Beta : Nasa {
            doc /* The system shall transfer a call. */
            attribute :>> successCriteria = "95 % of the transfers in the exercise reach the right centre within 10 s";
            attribute :>> phase = "qualification";
            attribute :>> level = "system";
            attribute :>> owner = "Operations";
        }
        requirement <'C3'> Delta : Nasa {
            doc /* The system shall log each call. */
            @StatusInfo { status = StatusKind::done; }
        }
    }
    package Units {
        requirement <'U1'> TrackUnits {
            doc /* The system shall track units. */
            verification <'U1.1'> TracksTwo {
                doc /* WHEN two units move THEN both are tracked */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                objective { verify TrackUnits; }
            }
        }
    }
    item answerSchema : Artifact { attribute :>> path = "cli/answer.schema.json"; attribute :>> role = "contract"; }
    item listMockup : Artifact {
        attribute :>> path = "cli/list.html";
        attribute :>> role = "design";
        @StatusInfo { status = StatusKind::tbc; }
    }
    dependency from Calls::Alpha to answerSchema, listMockup;
    part centre;
    satisfy Calls::Alpha by centre;
    satisfy Calls::Delta by centre;
    satisfy Units::TrackUnits by centre;
}
