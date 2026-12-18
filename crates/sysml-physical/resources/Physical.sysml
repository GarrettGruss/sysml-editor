/* Metadata for the generated physical model (D175). Every generated part and action carries
 * @CodeRef; @Infrastructure marks physical elements that need no logical allocation (D178). */
library package Physical {
    // 'language' is quoted because language is a SysML keyword.
    metadata def CodeRef {
        attribute path : ScalarValues::String;
        attribute symbol : ScalarValues::String;
        attribute 'language' : ScalarValues::String;
    }

    metadata def Infrastructure;

    /* One allocation of a logical element to a physical one (D176), keyed by e_ IDs from
     * .sysml/ids.json so a rename or move does not break it. targetPath and targetSymbol are
     * hints that name the target in messages when it has been removed. */
    metadata def Allocation {
        attribute source : ScalarValues::String;
        attribute target : ScalarValues::String[0..1];
        // Instead of target: a glob over @CodeRef paths, for example "src/dodaf/**".
        attribute targetGlob : ScalarValues::String[0..1];
        attribute targetPath : ScalarValues::String;
        attribute targetSymbol : ScalarValues::String;
    }
}
