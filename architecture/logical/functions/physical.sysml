package FnSysmlPhysical {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of SysmlPhysical, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Extracting {
        doc /* Functions of SourceExtraction about extracting. */
        #SystemFunction action def ExtractSourceFacts {
            doc /* Read modules, public entry points and calls from source files. */
        }
        #SystemFunction action def RenderPhysicalModel {
            doc /* Write the generated model as SysML text in a stable order. */
        }
    }

    package Identity {
        doc /* Functions of PhysicalIds about identity. */
        #SystemFunction action def MatchPhysicalIds {
            doc /* Reuse an element's ID when its symbol only moved or was renamed. */
        }
    }

    package Allocation {
        doc /* Functions of AllocationRecords about allocation. */
        #SystemFunction action def AllocateLogicalElement {
            doc /* Allocate or unallocate a logical element to physical targets. */
        }
        #SystemFunction action def ReadAllocations {
            doc /* Read and write allocation records in a stable order. */
        }
    }

    package Drift {
        doc /* Functions of DriftCheck about drift. */
        #SystemFunction action def CheckPhysicalDrift {
            doc /* Report unallocated functions, untraced code and allocations to removed symbols. */
        }
        #SystemFunction action def CheckArchitectureInterfaces {
            doc /* Compare the code dependencies between components with the interfaces between them. */
        }
    }

    package Settings {
        doc /* Functions of PhysicalConfig about settings. */
        #SystemFunction action def ReadPhysicalSettings {
            doc /* Read and validate the [physical] table of the manifest. */
        }
    }

    package Running {
        doc /* Functions of PhysicalRun about running. */
        #SystemFunction action def RunPhysicalOperation {
            doc /* Extract and write the model, or check it for drift, and report the result. */
        }
        #SystemFunction action def AnswerPhysicalTool {
            doc /* Answer sysml_physical_extract, sysml_physical_allocate and sysml_physical_check. */
        }
    }
}
