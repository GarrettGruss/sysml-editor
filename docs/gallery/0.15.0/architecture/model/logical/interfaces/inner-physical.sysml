package InnerPhysical {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces below the SysmlPhysical subsystem: how the entry points reach extraction and the drift check, and what the parts of the mapping tool exchange. */
    item def PhysicalElementList {
        doc /* The elements read from source code: modules, public entry points and the calls between them, each with its code reference and the hash of its text. */
    }
    item def PhysicalModelText {
        doc /* The generated physical model as SysML text in a stable order. */
    }
    item def PhysicalExtractOptions {
        doc /* What to extract: the source folder, the languages, the output file and the name of the generated package. */
    }
    item def PhysicalFileTexts {
        doc /* The texts of the project's SysML files and of its ID file, as the drift check reads them. */
    }
    item def PhysicalAllocationList {
        doc /* The allocations of logical elements to modules, entry points or code globs, each with the IDs of its source and its targets. */
    }
    item def PhysicalFindingList {
        doc /* The findings of a check: each with a code, a severity, a file and a position, and a message. */
    }
    item def PhysicalSettings {
        doc /* The settings of the physical table of sysml.toml: source folder, languages, depth, exclusions and the checks that are switched on. */
    }
    item def PhysicalLibraryText {
        doc /* The text of the metadata library that defines the code reference and the infrastructure marker. */
    }

    port def PhysicalIdSourcePort {
        doc /* The calling end of PhysicalIdSource: the ID matching reads the extracted elements. */
        in item physicalElementList : PhysicalElementList;
    }
    interface def PhysicalIdSource {
        doc /* The ID matching reads the extracted elements and their code references and symbol hashes, to give a moved or renamed element the ID it had before. */
        end caller : PhysicalIdSourcePort;
        end provider : ~PhysicalIdSourcePort;
        flow of PhysicalElementList from provider.physicalElementList to caller.physicalElementList;
    }

    port def PhysicalDriftReadsPort {
        doc /* The calling end of PhysicalDriftReads: the allocation records hand over their allocations and receive the findings. */
        out item physicalAllocationList : PhysicalAllocationList;
        in item physicalFindingList : PhysicalFindingList;
    }
    interface def PhysicalDriftReads {
        doc /* After the allocation file is read or changed, the drift check reads the allocations and reports what they leave open or break. */
        end caller : PhysicalDriftReadsPort;
        end provider : ~PhysicalDriftReadsPort;
        flow of PhysicalAllocationList from caller.physicalAllocationList to provider.physicalAllocationList;
        flow of PhysicalFindingList from provider.physicalFindingList to caller.physicalFindingList;
    }

    port def PhysicalSettingsReadsPort {
        doc /* The calling end of PhysicalSettingsReads: the runner asks for the settings and the library. */
        in item physicalSettings : PhysicalSettings;
        in item physicalLibraryText : PhysicalLibraryText;
    }
    interface def PhysicalSettingsReads {
        doc /* The runner reads the settings of the project and the metadata library before it extracts or checks. */
        end caller : PhysicalSettingsReadsPort;
        end provider : ~PhysicalSettingsReadsPort;
        flow of PhysicalSettings from provider.physicalSettings to caller.physicalSettings;
        flow of PhysicalLibraryText from provider.physicalLibraryText to caller.physicalLibraryText;
    }

    port def PhysicalExtractionCallsPort {
        doc /* The calling end of PhysicalExtractionCalls: the entry points ask for a model and receive its text. */
        out item physicalExtractOptions : PhysicalExtractOptions;
        in item physicalModelText : PhysicalModelText;
    }
    interface def PhysicalExtractionCalls {
        doc /* The entry points ask the extraction to read the source code and give back the generated model with stable IDs. */
        end caller : PhysicalExtractionCallsPort;
        end provider : ~PhysicalExtractionCallsPort;
        flow of PhysicalExtractOptions from caller.physicalExtractOptions to provider.physicalExtractOptions;
        flow of PhysicalModelText from provider.physicalModelText to caller.physicalModelText;
    }

    port def PhysicalMappingCallsPort {
        doc /* The calling end of PhysicalMappingCalls: the entry points hand over the file texts and receive the findings. */
        out item physicalFileTexts : PhysicalFileTexts;
        in item physicalFindingList : PhysicalFindingList;
    }
    interface def PhysicalMappingCalls {
        doc /* The entry points ask the mapping to check the logical model against the allocations and the generated model, and to change the allocation file. */
        end caller : PhysicalMappingCallsPort;
        end provider : ~PhysicalMappingCallsPort;
        flow of PhysicalFileTexts from caller.physicalFileTexts to provider.physicalFileTexts;
        flow of PhysicalFindingList from provider.physicalFindingList to caller.physicalFindingList;
    }
}
