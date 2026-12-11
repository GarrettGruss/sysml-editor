package Fleet {
    private import ScalarValues::*;
    doc /* The fleet model: every Wheel and Engine of the cars. */

    part def Vehicle {
        doc /* A vehicle with an Engine. */
        attribute mass : Real;
    }

    package Assemblies {
        private import ScalarValues::*;
        part def Wheel;
        part def Engine {
            doc /* The engine of a vehicle. */
            attribute power : Real;
        }
        part spare : Wheel;
    }

    package Config {
        private import Assemblies::*;
        part def Setup {
            part w : Wheel;
            part e : Engine;
        }
        package Deep {
            part def Leaf :> Assemblies::Wheel;
        }
    }

    package Tools {
        part def Hammer;
        part def Saw :> Hammer;
        part kit : Saw;
    }

    package Standalone {
        part def Alone;
    }

    part car : Vehicle {
        part front : Assemblies::Wheel;
        part motor : Assemblies::Engine;
        part tool : Tools::Hammer;
    }
}
