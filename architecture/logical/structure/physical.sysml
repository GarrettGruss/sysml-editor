package SysmlPhysicalStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import FnSysmlPhysical::*;
    doc /* The parts of SysmlPhysical: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def SysmlPhysical {
        doc /* The logical-physical mapping tool: it extracts modules and public entry points from source code into a generated SysML model with stable IDs, keeps allocations from logical elements to code, and reports drift. */
        part extraction : Extraction;
        part mapping : Mapping;
        part operations : Operations;
        port cliPhysicalCalls : ~CliPhysicalCallsPort;
        port serverPhysicalCalls : ~ServerPhysicalCallsPort;
        port physicalCoreCalls : PhysicalCoreCallsPort;
        port bridgePhysicalCalls : ~BridgePhysicalCallsPort;
    }

    #Component part def Extraction {
        doc /* Reads source code and writes the generated physical model. */
        part sourceExtraction : SourceExtraction;
        part physicalIds : PhysicalIds;
    }

    #Leaf part def SourceExtraction {
        doc /* Reads Rust, TypeScript and Python files with tree-sitter into modules, entry points and dependency edges, and renders them as SysML text. */
        @Owns { glob = "crates/sysml-physical/src/extract/**"; }
        @Owns { glob = "crates/sysml-physical/src/model.rs"; }
        perform action extractSourceFacts : Extracting::ExtractSourceFacts;
        perform action renderPhysicalModel : Extracting::RenderPhysicalModel;
    }

    #Leaf part def PhysicalIds {
        doc /* Gives generated elements stable IDs across moves and renames by matching the code reference, then the symbol hash. */
        @Owns { glob = "crates/sysml-physical/src/ids.rs"; }
        perform action matchPhysicalIds : Identity::MatchPhysicalIds;
    }

    #Component part def Mapping {
        doc /* The links between logical elements and code, and the check of those links. */
        part allocationRecords : AllocationRecords;
        part driftCheck : DriftCheck;
    }

    #Leaf part def AllocationRecords {
        doc /* The allocation file: add and remove allocations of logical elements to modules, entry points or globs, by ID. */
        @Owns { glob = "crates/sysml-physical/src/{alloc,allocate}.rs"; }
        perform action allocateLogicalElement : Allocation::AllocateLogicalElement;
        perform action readAllocations : Allocation::ReadAllocations;
    }

    #Leaf part def DriftCheck {
        doc /* Reports logical functions without allocation, code that traces to no logical element, allocations to removed symbols and, optionally, code dependencies between components that have no interface. */
        @Owns { glob = "crates/sysml-physical/src/check.rs"; }
        perform action checkPhysicalDrift : Drift::CheckPhysicalDrift;
        perform action checkArchitectureInterfaces : Drift::CheckArchitectureInterfaces;
    }

    #Component part def Operations {
        doc /* Settings and the entry points that the command line, server and agent tools call. */
        part physicalConfig : PhysicalConfig;
        part physicalRun : PhysicalRun;
    }

    #Leaf part def PhysicalConfig {
        doc /* The [physical] table of sysml.toml, the embedded metadata library and the crate's module list. */
        @Owns { glob = "crates/sysml-physical/src/{config,library,lib}.rs"; }
        @Owns { glob = "crates/sysml-physical/Cargo.toml"; }
        perform action readPhysicalSettings : Settings::ReadPhysicalSettings;
    }

    #Leaf part def PhysicalRun {
        doc /* The operations behind extract, allocate and check and the matching agent tools. */
        @Owns { glob = "crates/sysml-physical/src/{run,tools}.rs"; }
        perform action runPhysicalOperation : Running::RunPhysicalOperation;
        perform action answerPhysicalTool : Running::AnswerPhysicalTool;
    }
}
