package Plant {
    private import Fleet::*;
    doc /* The depot keeps one Vehicle and its Wheel. */
    part def Depot {
        part v : Vehicle;
        part w : Assemblies::Wheel;
        part s : Config::Setup;
        part h : Fleet::Tools::Hammer;
        part k : Tools::Saw;
    }
    part d : Depot;
    package Annex {
        part def Shed;
    }
}

package Standalone {
    part def Other;
}
