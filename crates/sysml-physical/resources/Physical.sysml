/* Metadata for the generated physical model (D175). Every generated part and action carries
 * @CodeRef; @Infrastructure marks physical elements that need no logical allocation (D178). */
library package Physical {
    metadata def CodeRef {
        attribute path : ScalarValues::String;
        attribute symbol : ScalarValues::String;
        attribute language : ScalarValues::String;
    }

    metadata def Infrastructure;
}
