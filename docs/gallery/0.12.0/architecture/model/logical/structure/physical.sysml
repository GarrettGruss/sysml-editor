/* Structure of the PhysicalModeler: level 3 subcomponents, ports and their code. */
package StructurePhysical {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of PhysicalModeler and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- PhysicalExtractor ---- */
    #System part def ExtractorFramework {
        doc /* The extractor framework: one extractor per language behind tree-sitter, import resolution across files and the per-file facts they return.
            Code: crates/sysml-physical/src/extract/mod.rs. */
        perform action extract : ExtractPhysical;
        port files : FilePort;
        port fromPhysicalModelBuilder : ~CallPort;
        port fromRunner : ~CallPort;
        port toPythonExtractor : CallPort;
        port toRustExtractor : CallPort;
        port toTypeScriptExtractor : CallPort;
    }
    #System part def RustExtractor {
        doc /* Extracts modules, public functions, types and call edges from Rust source.
            Code: crates/sysml-physical/src/extract/rust.rs. */
        perform action extractRust : ExtractRustFacts;
        port fromExtractorFramework : ~CallPort;
    }
    #System part def TypeScriptExtractor {
        doc /* Extracts modules, exports and call edges from TypeScript source.
            Code: crates/sysml-physical/src/extract/typescript.rs. */
        perform action extractTs : ExtractTypeScriptFacts;
        port fromExtractorFramework : ~CallPort;
    }
    #System part def PythonExtractor {
        doc /* Extracts modules, functions and classes from Python source.
            Code: crates/sysml-physical/src/extract/python.rs. */
        perform action extractPython : ExtractPythonFacts;
        port fromExtractorFramework : ~CallPort;
    }
    #System part def PhysicalModelBuilder {
        doc /* Builds the physical model from the extracted facts and renders it as deterministic SysML text with CodeRef anchors; embeds the CodeRef and Infrastructure metadata library.
            Code: crates/sysml-physical/src/{model,library}.rs. */
        perform action build : BuildPhysicalModel;
        port fromPhysicalIdAssigner : ~CallPort;
        port fromRunner : ~CallPort;
        port toCore : ModelPort;
        port toExtractorFramework : CallPort;
    }
    #System part def PhysicalIdAssigner {
        doc /* Assigns stable e_ IDs to the generated model, matching old and new elements by hash so a move keeps the ID.
            Code: crates/sysml-physical/src/ids.rs. */
        perform action assignIds : AssignPhysicalIds;
        port fromRunner : ~CallPort;
        port toCore : ModelPort;
        port toPhysicalModelBuilder : CallPort;
    }

    /* ---- AllocationManager ---- */
    #System part def AllocationFileCodec {
        doc /* Parses and writes allocations.sysml: allocation elements carrying the Allocation metadata with source and target IDs or a target glob, sorted and deterministic.
            Code: crates/sysml-physical/src/alloc.rs. */
        perform action codec : ReadWriteAllocations;
        port files : FilePort;
        port fromAllocationEditor : ~CallPort;
        port fromDriftChecker : ~CallPort;
        port fromRunner : ~CallPort;
        port toCore : ModelPort;
    }
    #System part def AllocationEditor {
        doc /* Adds or removes allocations from a logical element to a physical element or a folder glob, for sysml physical allocate and sysml_physical_allocate.
            Code: crates/sysml-physical/src/allocate.rs. */
        perform action allocateTo : AllocateLogical;
        port fromRunner : ~CallPort;
        port toAllocationFileCodec : CallPort;
        port toCore : ModelPort;
    }
    #System part def GlobMatcher {
        doc /* Glob matching for the include, exclude and infrastructure patterns of [physical] and for target globs. The code moved to sysml-core (the diagram tool handlers also use it to draw allocation lines in the diagram view model) and sysml-physical re-exports it as sysml_physical::glob; the module is owned by this leaf alone.
            Code: crates/sysml-core/src/glob.rs. */
        perform action matchGlob : MatchGlobs;
        port fromDriftChecker : ~CallPort;
        port fromRunner : ~CallPort;
    }

    /* ---- PhysicalRunner ---- */
    #System part def PhysicalConfigReader {
        doc /* Reads the [physical] table of sysml.toml: source, languages, roots, include, exclude, infrastructure, depth, call-edge-limit, untraced and architecture-check.
            Code: crates/sysml-physical/src/config.rs. */
        perform action config : ReadPhysicalConfig;
        port fromPhysicalVerbRunner : ~CallPort;
        port toCore : ModelPort;
    }
    #System part def PhysicalVerbRunner {
        doc /* The operations behind sysml physical extract, check and allocate: reads config, runs the extractor, the checker or the allocation editor and builds the report.
            Code: crates/sysml-physical/src/{lib,run}.rs. */
        perform action run : RunPhysicalVerb;
        port fromPhysicalToolHandlers : ~CallPort;
        port toAllocations : CallPort;
        port toCore : ModelPort;
        port toDriftChecker : CallPort;
        port toExtractor : CallPort;
        port toPhysicalConfigReader : CallPort;
    }
    #System part def PhysicalToolHandlers {
        doc /* The agent tool handlers sysml_physical_extract, sysml_physical_allocate and sysml_physical_check; they call the same functions as the CLI.
            Code: crates/sysml-physical/src/tools.rs. */
        perform action serve : ServePhysicalTools;
        perform action physicalExtract : SysMLEditorMcp::sysml_physical_extract;
        perform action physicalAllocate : SysMLEditorMcp::sysml_physical_allocate;
        perform action physicalCheck : SysMLEditorMcp::sysml_physical_check;
        port toAllocations : CallPort;
        port toPhysicalVerbRunner : CallPort;
    }

}
