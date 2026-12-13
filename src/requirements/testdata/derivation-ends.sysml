package DerivationEnds {
    private import RequirementDerivation::*;

    package Base {
        requirement <'B1'> baseReq;
        requirement <'B2'> otherReq;
    }

    // Ends named like the requirements they reference.
    package Named {
        requirement <'N1'> r1;
        requirement <'N2'> r2;
        #derivation connection {
            end #original r1 ::> r1;
            end #derive r2 ::> r2;
        }
    }

    // Crossed end names: the end called `a` references `b` and the other way round.
    package Crossed {
        requirement <'C1'> a;
        requirement <'C2'> b;
        #derivation connection {
            end #original b ::> a;
            end #derive a ::> b;
        }
    }

    // Names reached through an import, an alias and a nested path.
    package Reached {
        private import Base::*;
        alias aliased for Base::otherReq;
        requirement <'R1'> local;
        #derivation connection {
            end #original ::> baseReq;
            end #derive ::> local;
        }
        #derivation connection {
            end #original ::> aliased;
            end #derive ::> local;
        }
        #derivation connection {
            end #original ::> Base::baseReq;
            end #derive ::> Named::r2;
        }
    }
}
