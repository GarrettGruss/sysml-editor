package Planning {
    private import ScalarValues::*;
    doc /* The one word that SysML v2 lacks for planned work: a file that is not SysML and that a requirement or a definition points to. Status, reason and issue are the standard StatusInfo, Rationale and Issue. */

    enum def ArtifactRole {
        doc /* What a file counts for. */
        enum contract {
            doc /* The exact form of data: a JSON Schema, an API description, example messages. */
        }
        enum design {
            doc /* What is meant: a mockup, a screenshot, a sketch. Where it and a requirement differ, the requirement holds. */
        }
    }

    item def Artifact {
        doc /* A file that SysML should not hold. The element says where the file is, what it is for and in what format. */
        attribute path : String;
        attribute role : ArtifactRole;
        attribute format : String;
    }
}
