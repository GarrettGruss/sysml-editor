package Structure {
    private import ScalarValues::*;
    part def Engine {
        attribute power : Real;
        port fuel;
    }
    part def Wheel;
    item def Fuel;
    part def Vehicle {
        part engine : Engine;
        part wheels : Wheel[4];
        item tank : Fuel;
        attribute mass : Real;
    }
    part def Truck :> Vehicle {
        part trailer : Wheel;
    }
    part def Cab;
    part vehicle1 : Vehicle {
        part motor : Engine;
        part front : Wheel;
        part rear : Wheel;
        connection link connect front to rear;
        binding bnd bind front = rear;
        // the spare
        part spare : Wheel;
    }
    part garage {
        part carA : Vehicle;
        part carB : Truck;
    }
    action def Drive {
        action start;
        action run;
        action stop;
        succession s1 first start then run;
        succession s2 first run then stop;
    }
    state def Machine {
        state off;
        state on {
            state idle;
            state busy;
        }
        transition t1 first off then on;
    }
    dependency dep1 from Vehicle to Engine;
    dependency dep2 from Truck to Cab;
    package Inner {
        part def Gear;
        part gear1 : Gear;
    }
    part spare : Engine;
    part other : Cab;
    part def Orphan;
    part loose;
    action def Lone;
    state def LoneState;
}
