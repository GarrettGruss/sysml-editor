package FnSysmlPhysical {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import InnerPhysical::*;
    doc /* The functions of SysmlPhysical, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Extracting {
        doc /* Functions of SourceExtraction about extracting. */
        #SystemFunction action def ExtractSourceFacts {
            doc /* Read modules, public entry points and the calls between them from Rust, TypeScript and Python source files with tree-sitter, and resolve the imports between modules. */
            @Code { glob = "crates/sysml-physical/src/extract/**"; }
            out item physicalElementList : PhysicalElementList;
        }
        #SystemFunction action def RenderPhysicalModel {
            doc /* Write the generated model as SysML text in a stable order: files, symbols and edges sorted, each with its code reference and symbol hash. */
            @Code { glob = "crates/sysml-physical/src/model.rs"; place = "pub fn render(&self)"; }
            in item physicalElementList : PhysicalElementList;
            out item physicalModelText : PhysicalModelText;
        }
    }
    package Identity {
        doc /* Functions of PhysicalIds about identity. */
        #SystemFunction action def MatchPhysicalIds {
            doc /* Reuse an element's ID when its symbol only moved or was renamed, by matching the code reference first, the symbol hash second and, when only one candidate fits, the structure (marked as such because the committed hash may be stale), and report what was reused, added and removed. */
            @Code { glob = "crates/sysml-physical/src/ids.rs"; symbol = "assign_ids"; }
            in item physicalElementList : PhysicalElementList;
        }
    }
    package Allocation {
        doc /* Functions of AllocationRecords about allocation. */
        #SystemFunction action def AllocateLogicalElement {
            doc /* Allocate or unallocate a logical element to modules, entry points or code globs, one at a time or from a batch, by qualified name, path and symbol or ID; repeating it changes nothing. */
            @Code { glob = "crates/sysml-physical/src/allocate.rs"; symbol = "allocate"; }
            @Code { glob = "crates/sysml-physical/src/allocate.rs"; symbol = "parse_batch"; }
            in item physicalRequest : PhysicalRequest;
            out item physicalReport : PhysicalReport;
        }
        #SystemFunction action def ReadAllocations {
            doc /* Read the allocation file: one allocation for each element, with IDs from the ID file so that renames and moves do not break them. */
            @Code { glob = "crates/sysml-physical/src/alloc.rs"; }
            out item physicalAllocationList : PhysicalAllocationList;
        }
        #SystemFunction action def WriteAllocations {
            doc /* Write the allocations back to the allocation file in a stable order, one record for each element, dropping duplicates, so that the file changes only when an allocation does. */
            @Code { glob = "crates/sysml-physical/src/alloc.rs"; }
            in item physicalAllocationList : PhysicalAllocationList;
        }
    }
    package Drift {
        doc /* Functions of DriftCheck about drift. */
        #SystemFunction action def CheckPhysicalDrift {
            doc /* Report logical functions without allocation, code that traces to no logical element, allocations to removed symbols and globs that match nothing, a planned function (status open) as no finding and a still open function that is allocated to code that exists as a warning, and parts with more than one owner when asked. */
            @Code { glob = "crates/sysml-physical/src/check.rs"; symbol = "check"; }
            in item physicalFileTexts : PhysicalFileTexts;
            out item physicalFindingList : PhysicalFindingList;
        }
        #SystemFunction action def CheckArchitectureInterfaces {
            doc /* Compare the code dependencies between components with the interfaces between them, and report dependencies that no interface covers and interfaces that no dependency realises. */
            @Code { glob = "crates/sysml-physical/src/check.rs"; place = "fn architecture("; }
            in item physicalFileTexts : PhysicalFileTexts;
            out item physicalFindingList : PhysicalFindingList;
        }
    }
    package Settings {
        doc /* Functions of PhysicalConfig about settings. */
        #SystemFunction action def ReadPhysicalSettings {
            doc /* Read and validate the physical table of the manifest: unknown keys warn and wrong values are errors. */
            @Code { glob = "crates/sysml-physical/src/config.rs"; symbol = "parse_physical"; }
            out item physicalSettings : PhysicalSettings;
        }
        #SystemFunction action def ProvidePhysicalLibrary {
            doc /* Give the metadata library that defines the code reference and the infrastructure marker, so that the generated model and the allocations can use them. */
            @Code { glob = "crates/sysml-physical/src/library.rs"; }
            out item physicalLibraryText : PhysicalLibraryText;
        }
    }
    package Running {
        doc /* Functions of PhysicalRun about running. */
        #SystemFunction action def ExtractPhysicalModelToDisk {
            doc /* Extract the source code of the project, give the elements their IDs and write the generated model, the library and the ID file, or with the check option only report structural differences. */
            @Code { glob = "crates/sysml-physical/src/run.rs"; symbol = "extract_to_disk"; }
            in item physicalExtractOptions : PhysicalExtractOptions;
            out item physicalReport : PhysicalReport;
        }
        #SystemFunction action def PlanPhysicalInit {
            doc /* Find the languages and source folders of the repository and plan the physical table of sysml.toml; without source code a table with comments that a person completes (sysml physical init, sysml init). */
            @Code { glob = "crates/sysml-physical/src/init.rs"; symbol = "find"; }
            @Code { glob = "crates/sysml-physical/src/init.rs"; symbol = "table_text"; }
        }
        #SystemFunction action def CheckPhysicalProject {
            doc /* Read the files of a project folder and report the drift of the logical model, the allocations and the physical model as a list of findings. */
            @Code { glob = "crates/sysml-physical/src/run.rs"; symbol = "check_dir"; }
            in item physicalRequest : PhysicalRequest;
            out item physicalReport : PhysicalReport;
        }
        #SystemFunction action def AnswerPhysicalTool {
            doc /* Answer the agent tools sysml_physical_extract, sysml_physical_allocate and sysml_physical_check with the same data as the command line. */
            @Code { glob = "crates/sysml-physical/src/tools.rs"; }
            in item toolCall : ToolCall;
            out item toolResult : ToolResult;
        }
    }
}
