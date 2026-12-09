package Variability {
    private import ScalarValues::*;
    part def Engine;
    part def Cyl4 :> Engine;
    part def Cyl6 :> Engine;
    part def Vehicle {
        variation part engine : Engine {
            variant part e4 : Cyl4;
            variant part e6 : Cyl6;
        }
        attribute mass : Real;
    }
    part def Options {
        part a : Cyl4;
        part b : Cyl6;
    }
    variation part def Choice {
        variant part left : Cyl4;
        variant part right : Cyl6;
    }
    variation part def Bare;
    variation part def Mixed {
        variant part v1 : Cyl4;
        part v2 : Cyl6;
        attribute x : Real;
    }
    part def Plain;
    abstract part def Base;
    part myCar : Vehicle;
    part chosen : Vehicle {
        part :>> engine = engine::e6;
    }
    part chosen2 : Vehicle {
        part :>> engine = engine::e4 { doc /* four */ }
    }
    part other : Plain;
}
