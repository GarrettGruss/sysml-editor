/*
 * NASA Systems Engineering library (optional).
 *
 * Declares the verification planning properties of NASA SE Handbook Appendix D, Table D-1
 * (Requirements Verification Matrix) as attributes of a requirement definition. Type a requirement with
 * NasaRequirement and redefine the attributes it needs:
 *
 *   requirement dispatchTime : NasaSE::NasaRequirement {
 *       attribute :>> successCriteria = "95% of test calls assigned within 60 s";
 *       attribute :>> phase = NasaSE::VerificationPhase::qualification;
 *   }
 *
 * The verification matrix of the requirements editor and sysml_read_verification_matrix show each attribute
 * as a column. Pass/fail results are not part of the requirement; they belong to a verification run.
 */
package NasaSE {
    private import ScalarValues::*;

    /* When the verification activity takes place. */
    enum def VerificationPhase {
        doc /* Phase of the verification activity (Table D-1, "Phase"). */
        enum development;
        enum integration;
        enum qualification;
        enum acceptance;
        enum operational;
    }

    /* A requirement with the verification planning columns of Table D-1. */
    requirement def NasaRequirement {
        doc /* A requirement with NASA SE Handbook Table D-1 verification planning properties. */
        attribute successCriteria : String;
        attribute facility : String;
        attribute phase : VerificationPhase;
        attribute acceptanceRequirement : Boolean;
        attribute preflightAcceptance : Boolean;
        attribute performingOrganization : String;
    }
}
