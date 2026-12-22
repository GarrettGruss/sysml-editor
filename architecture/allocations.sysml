// Allocations of logical elements to physical ones (hand-maintained, D176).
// source is an e_ ID from .sysml/ids.json, and so is target: a rename or move keeps them valid.
// targetGlob replaces target: a glob over @CodeRef paths (`;` separates patterns, a leading
// `!` excludes, {a,b} lists alternatives); it covers every module and entry point it matches.
// targetPath and targetSymbol only name the target in messages if it is removed.
package Allocations {
    private import Physical::*;
    allocation a_e_03tnn1vjh3a2_c8f7cc71 {
        @Allocation { source = "e_03tnn1vjh3a2"; target = "e_14k9a056w5e8"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#shownInList"; }
    }
    allocation a_e_0699arwgvh7r_69aa844c {
        @Allocation { source = "e_0699arwgvh7r"; target = "e_726m9gn6g9t8"; targetPath = "src/tree/new-entry-flow.ts"; targetSymbol = "src/tree/new-entry-flow"; }
    }
    allocation a_e_0ag9j22cvcfq_a74eae18 {
        @Allocation { source = "e_0ag9j22cvcfq"; target = "e_4cmdg1d2nfgz"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_0eqtnhb2c34e_2e27dff7 {
        @Allocation { source = "e_0eqtnhb2c34e"; targetGlob = "src/client/rename-save**"; }
    }
    allocation a_e_0eqtnhb2c34e_74d64b38 {
        @Allocation { source = "e_0eqtnhb2c34e"; target = "e_k2repve83w2b"; targetPath = "src/client/plan-requests.ts"; targetSymbol = "src/client/plan-requests"; }
    }
    allocation a_e_0ez0y5w9aara_15951f77 {
        @Allocation { source = "e_0ez0y5w9aara"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_0mdgyahzkt0f_b7b97928 {
        @Allocation { source = "e_0mdgyahzkt0f"; target = "e_8md3rsjetn44"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd::run"; }
    }
    allocation a_e_0mfmqnj2ch7x_c3f5bede {
        @Allocation { source = "e_0mfmqnj2ch7x"; target = "e_f5ghwsj06agh"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model"; }
    }
    allocation a_e_0mfmqnj2ch7x_96b6e74c {
        @Allocation { source = "e_0mfmqnj2ch7x"; target = "e_hqd6vwzhkfxj"; targetPath = "src/diagram/relations.ts"; targetSymbol = "src/diagram/relations"; }
    }
    allocation a_e_0mfmqnj2ch7x_08d39486 {
        @Allocation { source = "e_0mfmqnj2ch7x"; target = "e_ngdtxny49xp8"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_0mv1a4t0kgjh_a133c8b7 {
        @Allocation { source = "e_0mv1a4t0kgjh"; target = "e_535py3msyq3n"; targetPath = "crates/sysml-physical/src/config.rs"; targetSymbol = "crates::sysml-physical::config"; }
    }
    allocation a_e_0rg3xw1h3z9z_3e903a1c {
        @Allocation { source = "e_0rg3xw1h3z9z"; target = "e_9g1a9tqxwm3c"; targetPath = "src/diagram/palette.ts"; targetSymbol = "src/diagram/palette"; }
    }
    allocation a_e_0rg3xw1h3z9z_5888fc34 {
        @Allocation { source = "e_0rg3xw1h3z9z"; target = "e_ff2fk64c6xdw"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create"; }
    }
    allocation a_e_0rg3xw1h3z9z_450237bc {
        @Allocation { source = "e_0rg3xw1h3z9z"; target = "e_knmrk8mbp5b2"; targetPath = "src/diagram/edits.ts"; targetSymbol = "src/diagram/edits"; }
    }
    allocation a_e_0rg3xw1h3z9z_3ac1c3c8 {
        @Allocation { source = "e_0rg3xw1h3z9z"; target = "e_qxswxgx6arh5"; targetPath = "src/diagram/new-diagram.ts"; targetSymbol = "src/diagram/new-diagram"; }
    }
    allocation a_e_0rg3xw1h3z9z_6a50e088 {
        @Allocation { source = "e_0rg3xw1h3z9z"; target = "e_rx9s7wp63cb5"; targetPath = "src/diagram/authoring.ts"; targetSymbol = "src/diagram/authoring"; }
    }
    allocation a_e_0rg3xw1h3z9z_2989d7d0 {
        @Allocation { source = "e_0rg3xw1h3z9z"; target = "e_stv30b45xwxy"; targetPath = "src/diagram/naming.ts"; targetSymbol = "src/diagram/naming"; }
    }
    allocation a_e_0rg3xw1h3z9z_046621e0 {
        @Allocation { source = "e_0rg3xw1h3z9z"; target = "e_wwvbh2kzx9vr"; targetPath = "src/diagram/clipboard.ts"; targetSymbol = "src/diagram/clipboard"; }
    }
    allocation a_e_0s1v6z3z2k1x_aa2cce7f {
        @Allocation { source = "e_0s1v6z3z2k1x"; target = "e_dep5m69j9e7a"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_0tsxe5wmaqaf_b7b97928 {
        @Allocation { source = "e_0tsxe5wmaqaf"; target = "e_8md3rsjetn44"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd::run"; }
    }
    allocation a_e_109bfwnmbpys_a44ba368 {
        @Allocation { source = "e_109bfwnmbpys"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_12ytp1ye22zg_108b84fd {
        @Allocation { source = "e_12ytp1ye22zg"; target = "e_j1hcmq5ay28p"; targetPath = "crates/sysml-ls/src/hub.rs"; targetSymbol = "crates::sysml-ls::hub"; }
    }
    allocation a_e_13y5t61cwwnj_7c223e6d {
        @Allocation { source = "e_13y5t61cwwnj"; target = "e_fx18cmx6hyjm"; targetPath = "src/tree/library-commands.ts"; targetSymbol = "src/tree/library-commands#registerLibraryCommands"; }
    }
    allocation a_e_15vmv1egvewj_8c63070d {
        @Allocation { source = "e_15vmv1egvewj"; target = "e_vxwtt5ymd51y"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::sub_command"; }
    }
    allocation a_e_1ba7b7egf7m8_b6cfc0b1 {
        @Allocation { source = "e_1ba7b7egf7m8"; target = "e_cvf4vcgkdknn"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_1bzygat9bnrx_e1d38ed8 {
        @Allocation { source = "e_1bzygat9bnrx"; target = "e_j79kpe1dmk5e"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::run"; }
    }
    allocation a_e_1e9qtcq0d7ap_54d741fc {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_0r9vt86zv25n"; targetPath = "src/diagram/selection-follow.ts"; targetSymbol = "src/diagram/selection-follow"; }
    }
    allocation a_e_1e9qtcq0d7ap_997f018a {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_253f6n120mgf"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change"; }
    }
    allocation a_e_1e9qtcq0d7ap_b449a374 {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_3chk2kwyytzc"; targetPath = "src/diagram/nav-history.ts"; targetSymbol = "src/diagram/nav-history"; }
    }
    allocation a_e_1e9qtcq0d7ap_7edc5148 {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_3r53aj3h2wqa"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change#structuralChange"; }
    }
    allocation a_e_1e9qtcq0d7ap_95a615c6 {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_7zzsdk32pqnz"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_1e9qtcq0d7ap_564e7354 {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_ddfq629zcyqq"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session"; }
    }
    allocation a_e_1e9qtcq0d7ap_7c234a96 {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_m9yg77jsj9ks"; targetPath = "src/diagram/gesture-drop.ts"; targetSymbol = "src/diagram/gesture-drop"; }
    }
    allocation a_e_1e9qtcq0d7ap_b74d1580 {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_mnax9y87gw8h"; targetPath = "src/diagram/open-phases.ts"; targetSymbol = "src/diagram/open-phases"; }
    }
    allocation a_e_1e9qtcq0d7ap_3bcb71f8 {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_r6t6fjn7kmv7"; targetPath = "src/diagram/protocol.ts"; targetSymbol = "src/diagram/protocol"; }
    }
    allocation a_e_1e9qtcq0d7ap_f986f134 {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_stv4tavbnw6p"; targetPath = "src/diagram/crossing-store.ts"; targetSymbol = "src/diagram/crossing-store"; }
    }
    allocation a_e_1e9qtcq0d7ap_507a2a8a {
        @Allocation { source = "e_1e9qtcq0d7ap"; target = "e_zw5731txf9ac"; targetPath = "src/diagram/intent-check.ts"; targetSymbol = "src/diagram/intent-check"; }
    }
    allocation a_e_1fn4hkqs9ntb_f0620b7e {
        @Allocation { source = "e_1fn4hkqs9ntb"; target = "e_4r10cv5t0dzx"; targetPath = "src/diagram/build-diagrams.ts"; targetSymbol = "src/diagram/build-diagrams"; }
    }
    allocation a_e_1fn4hkqs9ntb_95f7f3c8 {
        @Allocation { source = "e_1fn4hkqs9ntb"; target = "e_8qdd2tb4p39z"; targetPath = "src/diagram/build-command.ts"; targetSymbol = "src/diagram/build-command"; }
    }
    allocation a_e_1fn4hkqs9ntb_97225164 {
        @Allocation { source = "e_1fn4hkqs9ntb"; target = "e_d87dfjg3w8x3"; targetPath = "src/diagram/agent-service.ts"; targetSymbol = "src/diagram/agent-service"; }
    }
    allocation a_e_1j0rkbh343hc_108b84fd {
        @Allocation { source = "e_1j0rkbh343hc"; target = "e_j1hcmq5ay28p"; targetPath = "crates/sysml-ls/src/hub.rs"; targetSymbol = "crates::sysml-ls::hub"; }
    }
    allocation a_e_1ss2e5ktvp03_af51c073 {
        @Allocation { source = "e_1ss2e5ktvp03"; target = "e_f068gy0kmp70"; targetPath = ".github/workflows/deploy-branch-only.yml"; targetSymbol = ".github/workflows/deploy-branch-only.yml"; }
    }
    allocation a_e_1tsrp7jepk1c_e9ede5a5 {
        @Allocation { source = "e_1tsrp7jepk1c"; target = "e_ebrnf1gc20y5"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider#goToDefinition"; }
    }
    allocation a_e_1wpvvma6vybj_a44ba368 {
        @Allocation { source = "e_1wpvvma6vybj"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_1wq2rr9gm5ew_740ef3f8 {
        @Allocation { source = "e_1wq2rr9gm5ew"; target = "e_2ght2frv199p"; targetPath = "scripts/package-targets.ts"; targetSymbol = "scripts/package-targets"; }
    }
    allocation a_e_1wq2rr9gm5ew_f8ff985c {
        @Allocation { source = "e_1wq2rr9gm5ew"; target = "e_8acq0p1rd8ph"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_1wq2rr9gm5ew_c9cbfcb2 {
        @Allocation { source = "e_1wq2rr9gm5ew"; target = "e_h0f8kz66t2kn"; targetPath = "scripts/check-vsix.ts"; targetSymbol = "scripts/check-vsix"; }
    }
    allocation a_e_20v03t5cwqbe_5362d97e {
        @Allocation { source = "e_20v03t5cwqbe"; target = "e_8cbjnfvmt3h3"; targetPath = "crates/sysml-core/src/edit/direction.rs"; targetSymbol = "crates::sysml-core::edit::direction"; }
    }
    allocation a_e_20v03t5cwqbe_3da79af2 {
        @Allocation { source = "e_20v03t5cwqbe"; target = "e_bppvmx3yngc7"; targetPath = "crates/sysml-core/src/edit/comment.rs"; targetSymbol = "crates::sysml-core::edit::comment"; }
    }
    allocation a_e_20v03t5cwqbe_dec51ef6 {
        @Allocation { source = "e_20v03t5cwqbe"; target = "e_smzr0me4tsaw"; targetPath = "crates/sysml-core/src/edit/shorthand.rs"; targetSymbol = "crates::sysml-core::edit::shorthand"; }
    }
    allocation a_e_20v03t5cwqbe_0962d48c {
        @Allocation { source = "e_20v03t5cwqbe"; target = "e_t77awgmbh7vq"; targetPath = "crates/sysml-core/src/edit/expression.rs"; targetSymbol = "crates::sysml-core::edit::expression"; }
    }
    allocation a_e_20v03t5cwqbe_8d8ba016 {
        @Allocation { source = "e_20v03t5cwqbe"; target = "e_twb4hghmgzvw"; targetPath = "crates/sysml-core/src/edit/tagging.rs"; targetSymbol = "crates::sysml-core::edit::tagging"; }
    }
    allocation a_e_20v03t5cwqbe_06ae661c {
        @Allocation { source = "e_20v03t5cwqbe"; target = "e_xdpgxcatchnr"; targetPath = "crates/sysml-core/src/edit/decl.rs"; targetSymbol = "crates::sysml-core::edit::decl"; }
    }
    allocation a_e_20v03t5cwqbe_eafc7afe {
        @Allocation { source = "e_20v03t5cwqbe"; target = "e_zgdthbp95s6m"; targetPath = "crates/sysml-core/src/edit/props.rs"; targetSymbol = "crates::sysml-core::edit::props"; }
    }
    allocation a_e_20v92ykb8add_021f3613 {
        @Allocation { source = "e_20v92ykb8add"; target = "e_3fshz50t4f6m"; targetPath = "crates/sysml-cli/src/diagrams_cmd.rs"; targetSymbol = "crates::sysml-cli::diagrams_cmd"; }
    }
    allocation a_e_20v92ykb8add_c961fcc5 {
        @Allocation { source = "e_20v92ykb8add"; target = "e_g2xc104zjcvz"; targetPath = "crates/sysml-cli/src/diagram_check_cmd.rs"; targetSymbol = "crates::sysml-cli::diagram_check_cmd"; }
    }
    allocation a_e_20v92ykb8add_0cad20bf {
        @Allocation { source = "e_20v92ykb8add"; target = "e_kbngbj62k5bh"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_22cc6wwcva85_42ebe07f {
        @Allocation { source = "e_22cc6wwcva85"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_25k70tq5nrz6_b4c12a11 {
        @Allocation { source = "e_25k70tq5nrz6"; target = "e_aw2v34fg29hb"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::init"; }
    }
    allocation a_e_2c4ychmm4k7e_15951f77 {
        @Allocation { source = "e_2c4ychmm4k7e"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_2c7jb9x77t1f_8dbbd078 {
        @Allocation { source = "e_2c7jb9x77t1f"; target = "e_hy42807j3xfe"; targetPath = "src/extension.ts"; targetSymbol = "src/extension#activate"; }
    }
    allocation a_e_2g8jbvjnz1p3_ed626191 {
        @Allocation { source = "e_2g8jbvjnz1p3"; target = "e_a2arthxn49z0"; targetPath = "crates/sysml-core/src/lexer.rs"; targetSymbol = "crates::sysml-core::lexer"; }
    }
    allocation a_e_2hhethzhqtmm_42ebe07f {
        @Allocation { source = "e_2hhethzhqtmm"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_2jzmfeg9mjdy_1a69b454 {
        @Allocation { source = "e_2jzmfeg9mjdy"; target = "e_1h9n8r3n797q"; targetPath = "src/diagram/inside.ts"; targetSymbol = "src/diagram/inside"; }
    }
    allocation a_e_2jzmfeg9mjdy_ed3defb4 {
        @Allocation { source = "e_2jzmfeg9mjdy"; target = "e_4p5xc65db7e1"; targetPath = "src/diagram/diagram-index.ts"; targetSymbol = "src/diagram/diagram-index"; }
    }
    allocation a_e_2jzmfeg9mjdy_d69f578e {
        @Allocation { source = "e_2jzmfeg9mjdy"; target = "e_ehc2tsh9w5t5"; targetPath = "src/diagram/shown-in.ts"; targetSymbol = "src/diagram/shown-in"; }
    }
    allocation a_e_2jzmfeg9mjdy_477f78d8 {
        @Allocation { source = "e_2jzmfeg9mjdy"; target = "e_ne2xnppb0f2s"; targetPath = "src/diagram/origins.ts"; targetSymbol = "src/diagram/origins"; }
    }
    allocation a_e_2m0qdk8qv1j7_0615409d {
        @Allocation { source = "e_2m0qdk8qv1j7"; target = "e_ry5nreazcng0"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check::check_project"; }
    }
    allocation a_e_2s5zqkc7njg1_27f5d402 {
        @Allocation { source = "e_2s5zqkc7njg1"; target = "e_dt14jt4a8aqm"; targetPath = "src/command-events.ts"; targetSymbol = "src/command-events"; }
    }
    allocation a_e_2sd5bv8y31kh_15951f77 {
        @Allocation { source = "e_2sd5bv8y31kh"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_2t41hgzk66bv_1de81da2 {
        @Allocation { source = "e_2t41hgzk66bv"; target = "e_3exjn7xcpfnf"; targetPath = "crates/sysml-core/src/tools/package_tools.rs"; targetSymbol = "crates::sysml-core::tools::package_tools::call"; }
    }
    allocation a_e_2th5hn67kv09_0644a260 {
        @Allocation { source = "e_2th5hn67kv09"; target = "e_1v2ywbapx5t5"; targetPath = "src/requirements/matrix-shape.ts"; targetSymbol = "src/requirements/matrix-shape"; }
    }
    allocation a_e_2th5hn67kv09_c0f62030 {
        @Allocation { source = "e_2th5hn67kv09"; target = "e_2dyr1c395dnp"; targetPath = "src/requirements/matrix.ts"; targetSymbol = "src/requirements/matrix"; }
    }
    allocation a_e_2th5hn67kv09_fbb7fab4 {
        @Allocation { source = "e_2th5hn67kv09"; target = "e_rev82jpf52az"; targetPath = "src/requirements/matrix-attributes.ts"; targetSymbol = "src/requirements/matrix-attributes"; }
    }
    allocation a_e_2vgs5es7s6fg_a5e50ce1 {
        @Allocation { source = "e_2vgs5es7s6fg"; target = "e_dk1nafwkbr1k"; targetPath = "crates/sysml-physical/src/tools.rs"; targetSymbol = "crates::sysml-physical::tools::call"; }
    }
    allocation a_e_2wbvfj6hqk09_602c450a {
        @Allocation { source = "e_2wbvfj6hqk09"; target = "e_r34xmrw190ys"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read::call"; }
    }
    allocation a_e_2xzzhh0jgtwa_42ebe07f {
        @Allocation { source = "e_2xzzhh0jgtwa"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_2ye2bkg8aet2_895ec85e {
        @Allocation { source = "e_2ye2bkg8aet2"; target = "e_6pvh7fawyd86"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools::call"; }
    }
    allocation a_e_32ar4x9qb073_79e28010 {
        @Allocation { source = "e_32ar4x9qb073"; target = "e_jfqdtb97tzvd"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::run"; }
    }
    allocation a_e_35e3z648vvhj_04109f9b {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_35875fmb9xj3"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#restoreItems"; }
    }
    allocation a_e_35e3z648vvhj_791cd20f {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_5bmtz6n2gzc8"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#nestChange"; }
    }
    allocation a_e_35e3z648vvhj_dccbb877 {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_aqn76tsdrfde"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#nameNodesChange"; }
    }
    allocation a_e_35e3z648vvhj_940fad8c {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_df7nn61eb1ty"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#composeChanges"; }
    }
    allocation a_e_35e3z648vvhj_efccd65f {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_dgtm7bgp038s"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_35e3z648vvhj_2d7eb9f1 {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_hf36x5qc05r0"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#addStatementChange"; }
    }
    allocation a_e_35e3z648vvhj_c2ad0d24 {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_hp4x01qwx9kz"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#dropEntriesChange"; }
    }
    allocation a_e_35e3z648vvhj_9031b374 {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_kwds344t959v"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
    }
    allocation a_e_35e3z648vvhj_2e88756f {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_n79evmab7ppp"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeNodeAndLineChange"; }
    }
    allocation a_e_35e3z648vvhj_1b73b279 {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_nh68jbvxp5hf"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#retargetChange"; }
    }
    allocation a_e_35e3z648vvhj_9682fd72 {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_thdskby4s54q"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#reconnectChange"; }
    }
    allocation a_e_35e3z648vvhj_507957de {
        @Allocation { source = "e_35e3z648vvhj"; target = "e_xan1qq0e93dn"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeReferencesTo"; }
    }
    allocation a_e_3608h9n4jvp2_3b6e5636 {
        @Allocation { source = "e_3608h9n4jvp2"; target = "e_1xpspz2xh99n"; targetPath = "crates/sysml-core/src/tools/requirements_model.rs"; targetSymbol = "crates::sysml-core::tools::requirements_model"; }
    }
    allocation a_e_3608h9n4jvp2_ac3b923a {
        @Allocation { source = "e_3608h9n4jvp2"; target = "e_93pdw0sr0jqp"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools"; }
    }
    allocation a_e_36cme22e9r4t_aaeb70fa {
        @Allocation { source = "e_36cme22e9r4t"; target = "e_3q7ex6ty24fd"; targetPath = "crates/sysml-core/src/edit/list_names.rs"; targetSymbol = "crates::sysml-core::edit::list_names"; }
    }
    allocation a_e_36cme22e9r4t_fbfff860 {
        @Allocation { source = "e_36cme22e9r4t"; target = "e_k3nspp88npdy"; targetPath = "crates/sysml-core/src/edit/diagrams.rs"; targetSymbol = "crates::sysml-core::edit::diagrams"; }
    }
    allocation a_e_3803w0nnxywr_b165eb0b {
        @Allocation { source = "e_3803w0nnxywr"; target = "e_ds35ykp45997"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::tree"; }
    }
    allocation a_e_3bc785zp8zd5_366878d2 {
        @Allocation { source = "e_3bc785zp8zd5"; target = "e_16k2j0mmc4e1"; targetPath = "src/dodaf/command-flow.ts"; targetSymbol = "src/dodaf/command-flow"; }
    }
    allocation a_e_3bc785zp8zd5_96de415a {
        @Allocation { source = "e_3bc785zp8zd5"; target = "e_4q0ptnygmd28"; targetPath = "src/dodaf/commands.ts"; targetSymbol = "src/dodaf/commands"; }
    }
    allocation a_e_3exenkhfvs8r_895ec85e {
        @Allocation { source = "e_3exenkhfvs8r"; target = "e_6pvh7fawyd86"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools::call"; }
    }
    allocation a_e_3j306jxf5zjp_42ebe07f {
        @Allocation { source = "e_3j306jxf5zjp"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_3nem8krbtp4d_b63625e6 {
        @Allocation { source = "e_3nem8krbtp4d"; target = "e_xdynxcpm5f56"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit"; }
    }
    allocation a_e_3phq19txdwse_e1d38ed8 {
        @Allocation { source = "e_3phq19txdwse"; target = "e_j79kpe1dmk5e"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::run"; }
    }
    allocation a_e_3w2xw7hzsg0x_59500f0f {
        @Allocation { source = "e_3w2xw7hzsg0x"; target = "e_6915gsesbyr0"; targetPath = "crates/sysml-cli/src/args.rs"; targetSymbol = "crates::sysml-cli::args"; }
    }
    allocation a_e_3w2xw7hzsg0x_f111bf96 {
        @Allocation { source = "e_3w2xw7hzsg0x"; target = "e_mcfdzb4t78j3"; targetPath = "crates/sysml-cli/src/main.rs"; targetSymbol = "crates::sysml-cli"; }
    }
    allocation a_e_3yyprc92sema_497f03bb {
        @Allocation { source = "e_3yyprc92sema"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_3yyprc92sema_765df9bd {
        @Allocation { source = "e_3yyprc92sema"; target = "e_dj2zz4nb77qp"; targetPath = "crates/sysml-core/src/cst.rs"; targetSymbol = "crates::sysml-core::cst"; }
    }
    allocation a_e_410c1fprjcsd_42ebe07f {
        @Allocation { source = "e_410c1fprjcsd"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_41nnxdpkdpgp_5b689d50 {
        @Allocation { source = "e_41nnxdpkdpgp"; target = "e_252mnehjedzx"; targetPath = "src/webview/diagram/arial-measure.ts"; targetSymbol = "src/webview/diagram/arial-measure"; }
    }
    allocation a_e_41nnxdpkdpgp_e2ec5e74 {
        @Allocation { source = "e_41nnxdpkdpgp"; target = "e_38c657vgw6aa"; targetPath = "src/webview/diagram/summary.ts"; targetSymbol = "src/webview/diagram/summary"; }
    }
    allocation a_e_41nnxdpkdpgp_e4c195e4 {
        @Allocation { source = "e_41nnxdpkdpgp"; target = "e_6z6g06ydts63"; targetPath = "src/webview/diagram/cull.ts"; targetSymbol = "src/webview/diagram/cull"; }
    }
    allocation a_e_41nnxdpkdpgp_650c7ff0 {
        @Allocation { source = "e_41nnxdpkdpgp"; target = "e_c165e57v85vk"; targetPath = "src/webview/diagram/svg.ts"; targetSymbol = "src/webview/diagram/svg"; }
    }
    allocation a_e_41nnxdpkdpgp_52af1d30 {
        @Allocation { source = "e_41nnxdpkdpgp"; target = "e_msf5fyg00jw1"; targetPath = "src/webview/diagram/metrics.ts"; targetSymbol = "src/webview/diagram/metrics"; }
    }
    allocation a_e_41nnxdpkdpgp_b0ebeabe {
        @Allocation { source = "e_41nnxdpkdpgp"; target = "e_ns7b9ch2b972"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_41nnxdpkdpgp_e9010d8a {
        @Allocation { source = "e_41nnxdpkdpgp"; target = "e_yt301x9pzdrw"; targetPath = "src/webview/diagram/legend.ts"; targetSymbol = "src/webview/diagram/legend"; }
    }
    allocation a_e_434k6w34a2ym_0f2384c0 {
        @Allocation { source = "e_434k6w34a2ym"; target = "e_7hj0ha8555pa"; targetPath = "src/model-service/server-ops.ts"; targetSymbol = "src/model-service/server-ops"; }
    }
    allocation a_e_434k6w34a2ym_ff73e45c {
        @Allocation { source = "e_434k6w34a2ym"; target = "e_7tdcprn9vza9"; targetPath = "src/model-service/support.ts"; targetSymbol = "src/model-service/support"; }
    }
    allocation a_e_434k6w34a2ym_b54884a3 {
        @Allocation { source = "e_434k6w34a2ym"; target = "e_7yjze8j2s3sp"; targetPath = "src/model-service/index.ts"; targetSymbol = "src/model-service"; }
    }
    allocation a_e_434k6w34a2ym_2de7ba68 {
        @Allocation { source = "e_434k6w34a2ym"; target = "e_81ty6v9wy0tj"; targetPath = "src/model-service/browser.ts"; targetSymbol = "src/model-service/browser"; }
    }
    allocation a_e_434k6w34a2ym_3ea2e830 {
        @Allocation { source = "e_434k6w34a2ym"; target = "e_f5dxdsn797e8"; targetPath = "src/model-service/delete-file.ts"; targetSymbol = "src/model-service/delete-file"; }
    }
    allocation a_e_434k6w34a2ym_021a8ca4 {
        @Allocation { source = "e_434k6w34a2ym"; target = "e_mq6116yas616"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes"; }
    }
    allocation a_e_434k6w34a2ym_f536fde8 {
        @Allocation { source = "e_434k6w34a2ym"; target = "e_tzd7e2envkzs"; targetPath = "src/model-service/kinds.ts"; targetSymbol = "src/model-service/kinds"; }
    }
    allocation a_e_434k6w34a2ym_f5717984 {
        @Allocation { source = "e_434k6w34a2ym"; target = "e_x8z9c9mx17rh"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_43sycv7hs85m_6a71686a {
        @Allocation { source = "e_43sycv7hs85m"; target = "e_32g395pwkzdk"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_43sycv7hs85m_698a79dc {
        @Allocation { source = "e_43sycv7hs85m"; target = "e_vvhmrdgxp3r6"; targetPath = "src/diagnostics/diagram-publisher.ts"; targetSymbol = "src/diagnostics/diagram-publisher"; }
    }
    allocation a_e_46d1vnnahhvg_d15e20b0 {
        @Allocation { source = "e_46d1vnnahhvg"; target = "e_v61scqbwyxtb"; targetPath = "src/webview/shared/announce.ts"; targetSymbol = "src/webview/shared/announce"; }
    }
    allocation a_e_46tp05s9t9ab_adc79d9e {
        @Allocation { source = "e_46tp05s9t9ab"; target = "e_ncbma63qbsq0"; targetPath = "crates/sysml-physical/src/extract/mod.rs"; targetSymbol = "crates::sysml-physical::extract"; }
    }
    allocation a_e_48m42xq044zf_37021116 {
        @Allocation { source = "e_48m42xq044zf"; targetGlob = "scripts/viewer-data**"; }
    }
    allocation a_e_48m42xq044zf_48c97aa8 {
        @Allocation { source = "e_48m42xq044zf"; target = "e_fb6med0p9d2w"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_49krr0d7nxc6_fe102602 {
        @Allocation { source = "e_49krr0d7nxc6"; target = "e_7vmhdsermh6x"; targetPath = "crates/sysml-physical/src/extract/rust.rs"; targetSymbol = "crates::sysml-physical::extract::rust"; }
    }
    allocation a_e_4aa32se8e28e_8c8a87f2 {
        @Allocation { source = "e_4aa32se8e28e"; targetGlob = "scripts/gallery-viewer**"; }
    }
    allocation a_e_4aa32se8e28e_0a70ff88 {
        @Allocation { source = "e_4aa32se8e28e"; target = "e_qmdy9sh3vb1z"; targetPath = "scripts/gallery-build.ts"; targetSymbol = "scripts/gallery-build"; }
    }
    allocation a_e_4aa32se8e28e_9acd6764 {
        @Allocation { source = "e_4aa32se8e28e"; target = "e_r8w68h1ze0zv"; targetPath = "scripts/gallery-lib.ts"; targetSymbol = "scripts/gallery-lib"; }
    }
    allocation a_e_4bafxj7f00s6_b4297a21 {
        @Allocation { source = "e_4bafxj7f00s6"; target = "e_3ajsfn6nzgtm"; targetPath = "crates/sysml-core/src/inlay.rs"; targetSymbol = "crates::sysml-core::inlay::inlay_hints"; }
    }
    allocation a_e_4bafxj7f00s6_8b3e79b1 {
        @Allocation { source = "e_4bafxj7f00s6"; target = "e_bj59xmpq2t9j"; targetPath = "crates/sysml-core/src/inlay.rs"; targetSymbol = "crates::sysml-core::inlay"; }
    }
    allocation a_e_4bafxj7f00s6_eda3a761 {
        @Allocation { source = "e_4bafxj7f00s6"; target = "e_k5ntvtwjjmsy"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist"; }
    }
    allocation a_e_4fgcy1rxmzqt_d433052b {
        @Allocation { source = "e_4fgcy1rxmzqt"; target = "e_e61qr4wga3z6"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_4jgxdtc63y2f_a505363e {
        @Allocation { source = "e_4jgxdtc63y2f"; target = "e_hj3gbtsseyd2"; targetPath = "crates/sysml-cli/src/apply_cmd.rs"; targetSymbol = "crates::sysml-cli::apply_cmd::run"; }
    }
    allocation a_e_4m3h527jgwh1_f82b2914 {
        @Allocation { source = "e_4m3h527jgwh1"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_4nj6akezs264_a44ba368 {
        @Allocation { source = "e_4nj6akezs264"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_5017h3e5jjpt_42ebe07f {
        @Allocation { source = "e_5017h3e5jjpt"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_5791q73nbb5z_42ebe07f {
        @Allocation { source = "e_5791q73nbb5z"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_5bjv89170dg9_75176c7e {
        @Allocation { source = "e_5bjv89170dg9"; target = "e_4rj7pcceb5nk"; targetPath = "crates/sysml-core/src/edit/export_package.rs"; targetSymbol = "crates::sysml-core::edit::export_package"; }
    }
    allocation a_e_5bzt7akbe9f1_42ebe07f {
        @Allocation { source = "e_5bzt7akbe9f1"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_5cna9wsmfn94_7b3dd0ce {
        @Allocation { source = "e_5cna9wsmfn94"; target = "e_225wsg1nvfsv"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_5cna9wsmfn94_4dba2680 {
        @Allocation { source = "e_5cna9wsmfn94"; target = "e_q3tx61ta5jxz"; targetPath = "src/tree/drop.ts"; targetSymbol = "src/tree/drop"; }
    }
    allocation a_e_5ezgjjksmmyp_bdbc4b00 {
        @Allocation { source = "e_5ezgjjksmmyp"; target = "e_1eb4w0c9vevm"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_5ezgjjksmmyp_d7e04c30 {
        @Allocation { source = "e_5ezgjjksmmyp"; target = "e_rp1x065tyagm"; targetPath = "src/agent-channels.ts"; targetSymbol = "src/agent-channels"; }
    }
    allocation a_e_5f03bs5t665y_8dbbd078 {
        @Allocation { source = "e_5f03bs5t665y"; target = "e_hy42807j3xfe"; targetPath = "src/extension.ts"; targetSymbol = "src/extension#activate"; }
    }
    allocation a_e_5f076jj9vwd6_2d07127a {
        @Allocation { source = "e_5f076jj9vwd6"; target = "e_7yjqq5adevq7"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_5f076jj9vwd6_36cc9660 {
        @Allocation { source = "e_5f076jj9vwd6"; target = "e_chbkjbz25bte"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_5f076jj9vwd6_e4f73650 {
        @Allocation { source = "e_5f076jj9vwd6"; target = "e_kpgafthf2307"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_5fa43a2fq524_4812633d {
        @Allocation { source = "e_5fa43a2fq524"; target = "e_9j9thrgd422j"; targetPath = "crates/sysml-ls/src/winpipe.rs"; targetSymbol = "crates::sysml-ls::winpipe"; }
    }
    allocation a_e_5gtaakswzjwt_3379f538 {
        @Allocation { source = "e_5gtaakswzjwt"; target = "e_kvv63tw5faer"; targetPath = "crates/sysml-core/src/diagram/migrate.rs"; targetSymbol = "crates::sysml-core::diagram::migrate"; }
    }
    allocation a_e_5hn2fkh08mrg_8dbbd078 {
        @Allocation { source = "e_5hn2fkh08mrg"; target = "e_hy42807j3xfe"; targetPath = "src/extension.ts"; targetSymbol = "src/extension#activate"; }
    }
    allocation a_e_5n7h5yqq0xsc_dd032d5a {
        @Allocation { source = "e_5n7h5yqq0xsc"; target = "e_930vnnxsejqm"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools::call"; }
    }
    allocation a_e_5nfaqwsnk77j_e9dd15f7 {
        @Allocation { source = "e_5nfaqwsnk77j"; target = "e_mbsag4xswhwg"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_5pszeq6w6axa_60dff636 {
        @Allocation { source = "e_5pszeq6w6axa"; target = "e_g3bckt78r0qr"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools"; }
    }
    allocation a_e_5pszeq6w6axa_7aa43682 {
        @Allocation { source = "e_5pszeq6w6axa"; target = "e_q3yd9jfxrk45"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_5pszeq6w6axa_b0b8b5ea {
        @Allocation { source = "e_5pszeq6w6axa"; target = "e_rngemhqkcz60"; targetPath = "crates/sysml-core/src/tools/package_tools.rs"; targetSymbol = "crates::sysml-core::tools::package_tools"; }
    }
    allocation a_e_5r83ntx25wyn_dd7e97dc {
        @Allocation { source = "e_5r83ntx25wyn"; target = "e_0088vf1dsxb0"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename"; }
    }
    allocation a_e_5r83ntx25wyn_8c2605a6 {
        @Allocation { source = "e_5r83ntx25wyn"; target = "e_2nyyt0em6089"; targetPath = "crates/sysml-core/src/edit/repair.rs"; targetSymbol = "crates::sysml-core::edit::repair"; }
    }
    allocation a_e_5r83ntx25wyn_611fb00c {
        @Allocation { source = "e_5r83ntx25wyn"; target = "e_6yxj95jy9dse"; targetPath = "crates/sysml-core/src/edit/refs.rs"; targetSymbol = "crates::sysml-core::edit::refs"; }
    }
    allocation a_e_5r83ntx25wyn_8731748e {
        @Allocation { source = "e_5r83ntx25wyn"; target = "e_f0mbgsqqfkdw"; targetPath = "crates/sysml-core/src/edit/refscan.rs"; targetSymbol = "crates::sysml-core::edit::refscan"; }
    }
    allocation a_e_5r83ntx25wyn_4a0de062 {
        @Allocation { source = "e_5r83ntx25wyn"; target = "e_j6neje5zeb8x"; targetPath = "crates/sysml-core/src/edit/settype.rs"; targetSymbol = "crates::sysml-core::edit::settype"; }
    }
    allocation a_e_5r83ntx25wyn_ae089ca0 {
        @Allocation { source = "e_5r83ntx25wyn"; target = "e_kh91fwaee20a"; targetPath = "crates/sysml-core/src/edit/redefine.rs"; targetSymbol = "crates::sysml-core::edit::redefine"; }
    }
    allocation a_e_5r83ntx25wyn_2d80c5a6 {
        @Allocation { source = "e_5r83ntx25wyn"; target = "e_p2gw2j1fta1q"; targetPath = "crates/sysml-core/src/edit/specialize.rs"; targetSymbol = "crates::sysml-core::edit::specialize"; }
    }
    allocation a_e_5r83ntx25wyn_ea4d5c06 {
        @Allocation { source = "e_5r83ntx25wyn"; target = "e_tgecfxdgfneq"; targetPath = "crates/sysml-core/src/edit/follow.rs"; targetSymbol = "crates::sysml-core::edit::follow"; }
    }
    allocation a_e_5rdjsfhj8nqa_ec153e38 {
        @Allocation { source = "e_5rdjsfhj8nqa"; target = "e_8att09tra2jd"; targetPath = "src/webview/diagram/align.ts"; targetSymbol = "src/webview/diagram/align"; }
    }
    allocation a_e_5rdjsfhj8nqa_35f6e214 {
        @Allocation { source = "e_5rdjsfhj8nqa"; target = "e_8n2mfw909d67"; targetPath = "src/webview/diagram/arrange.ts"; targetSymbol = "src/webview/diagram/arrange"; }
    }
    allocation a_e_5rdjsfhj8nqa_f252ebfe {
        @Allocation { source = "e_5rdjsfhj8nqa"; target = "e_ke9vbqjymnn2"; targetPath = "src/webview/diagram/selection-layout.ts"; targetSymbol = "src/webview/diagram/selection-layout"; }
    }
    allocation a_e_5t09ydswrtaa_83c058c2 {
        @Allocation { source = "e_5t09ydswrtaa"; target = "e_x2nehzczfbtc"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_5wsqzk6dh5bq_1d99d08e {
        @Allocation { source = "e_5wsqzk6dh5bq"; target = "e_by5jz1cs34r6"; targetPath = "crates/sysml-core/src/edit/connect.rs"; targetSymbol = "crates::sysml-core::edit::connect"; }
    }
    allocation a_e_5wsqzk6dh5bq_39515016 {
        @Allocation { source = "e_5wsqzk6dh5bq"; target = "e_t4xrvyx0rmeq"; targetPath = "crates/sysml-core/src/edit/kinds.rs"; targetSymbol = "crates::sysml-core::edit::kinds"; }
    }
    allocation a_e_5xa4wfqwrcfn_f8ff985c {
        @Allocation { source = "e_5xa4wfqwrcfn"; target = "e_8acq0p1rd8ph"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_5xt6836c7p62_42ebe07f {
        @Allocation { source = "e_5xt6836c7p62"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_603wkgyg3kh4_43b030e2 {
        @Allocation { source = "e_603wkgyg3kh4"; target = "e_a1hggr7xq936"; targetPath = "crates/sysml-core/src/diagram/mod.rs"; targetSymbol = "crates::sysml-core::diagram"; }
    }
    allocation a_e_61b8kcah0epm_fbfff860 {
        @Allocation { source = "e_61b8kcah0epm"; target = "e_k3nspp88npdy"; targetPath = "crates/sysml-core/src/edit/diagrams.rs"; targetSymbol = "crates::sysml-core::edit::diagrams"; }
    }
    allocation a_e_645je67tqvc6_34ba22eb {
        @Allocation { source = "e_645je67tqvc6"; target = "e_byf9g62er7p3"; targetPath = "src/dodaf/library.ts"; targetSymbol = "src/dodaf/library#addLibrary"; }
    }
    allocation a_e_6549czg8kzgx_1957be28 {
        @Allocation { source = "e_6549czg8kzgx"; target = "e_gtbe0h2xd1yz"; targetPath = "crates/sysml-core/src/tools/write.rs"; targetSymbol = "crates::sysml-core::tools::write::call"; }
    }
    allocation a_e_6730r1hbdh8b_9be4f010 {
        @Allocation { source = "e_6730r1hbdh8b"; target = "e_mg35sj1144kb"; targetPath = "src/dodaf/library.ts"; targetSymbol = "src/dodaf/library"; }
    }
    allocation a_e_684hpj74n38k_42ebe07f {
        @Allocation { source = "e_684hpj74n38k"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_6akc4rkpdc87_1de81da2 {
        @Allocation { source = "e_6akc4rkpdc87"; target = "e_3exjn7xcpfnf"; targetPath = "crates/sysml-core/src/tools/package_tools.rs"; targetSymbol = "crates::sysml-core::tools::package_tools::call"; }
    }
    allocation a_e_6c47nn2mnq4v_15951f77 {
        @Allocation { source = "e_6c47nn2mnq4v"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_6czx8fmrgz32_d16177b9 {
        @Allocation { source = "e_6czx8fmrgz32"; target = "e_aj4jfqez32ew"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest"; }
    }
    allocation a_e_6erk1fxep8j3_42ebe07f {
        @Allocation { source = "e_6erk1fxep8j3"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_6f1b0mcdznsd_f9c8f8d0 {
        @Allocation { source = "e_6f1b0mcdznsd"; target = "e_ke5gp2v994xv"; targetPath = "src/client/core-setting.ts"; targetSymbol = "src/client/core-setting"; }
    }
    allocation a_e_6hpzqqvrcea6_ac23e648 {
        @Allocation { source = "e_6hpzqqvrcea6"; target = "e_j7knzzdt0dcm"; targetPath = "src/markdown/plugin.ts"; targetSymbol = "src/markdown/plugin"; }
    }
    allocation a_e_6n854gxfggbx_b31e75e8 {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_03t11vawffjy"; targetPath = "src/webview/diagram/marker.ts"; targetSymbol = "src/webview/diagram/marker"; }
    }
    allocation a_e_6n854gxfggbx_981b8f78 {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_1bh43efky6hb"; targetPath = "src/webview/diagram/relations.ts"; targetSymbol = "src/webview/diagram/relations"; }
    }
    allocation a_e_6n854gxfggbx_e84a7af8 {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_2t34a2s46f7h"; targetPath = "src/webview/diagram/path-strip.ts"; targetSymbol = "src/webview/diagram/path-strip"; }
    }
    allocation a_e_6n854gxfggbx_6a44af7a {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_5kkhjm02y5y6"; targetPath = "src/webview/diagram/panels.ts"; targetSymbol = "src/webview/diagram/panels"; }
    }
    allocation a_e_6n854gxfggbx_6a053320 {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_6zwadhaj61de"; targetPath = "src/webview/diagram/tools.ts"; targetSymbol = "src/webview/diagram/tools"; }
    }
    allocation a_e_6n854gxfggbx_9caaf92e {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_cbmagrbrxmgv"; targetPath = "src/webview/diagram/find.ts"; targetSymbol = "src/webview/diagram/find#stepMatch"; }
    }
    allocation a_e_6n854gxfggbx_c179b56a {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_e7a96yb53p4r"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_6n854gxfggbx_73ba8a01 {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_g2v799yrr7rs"; targetPath = "src/webview/diagram/find.ts"; targetSymbol = "src/webview/diagram/find#findMatches"; }
    }
    allocation a_e_6n854gxfggbx_7d6acbe6 {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_jhs1tdthk63z"; targetPath = "src/webview/diagram/menu.ts"; targetSymbol = "src/webview/diagram/menu"; }
    }
    allocation a_e_6n854gxfggbx_e1c38b6e {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_kw7ja2tsr7e4"; targetPath = "src/webview/diagram/find.ts"; targetSymbol = "src/webview/diagram/find#findStatus"; }
    }
    allocation a_e_6n854gxfggbx_e20d5b05 {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_rsje02v1h0gb"; targetPath = "src/webview/diagram/find.ts"; targetSymbol = "src/webview/diagram/find#centreOn"; }
    }
    allocation a_e_6n854gxfggbx_81465dd1 {
        @Allocation { source = "e_6n854gxfggbx"; target = "e_ty9x4akqekt8"; targetPath = "src/webview/diagram/find.ts"; targetSymbol = "src/webview/diagram/find#findKeyAction"; }
    }
    allocation a_e_6wpgka5yztx6_8449bc24 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_1dywg0a354g2"; targetPath = "src/webview/diagram/layout-groups.ts"; targetSymbol = "src/webview/diagram/layout-groups"; }
    }
    allocation a_e_6wpgka5yztx6_983121b4 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_1jwy3aatta2a"; targetPath = "src/diagram/lanes.ts"; targetSymbol = "src/diagram/lanes"; }
    }
    allocation a_e_6wpgka5yztx6_3f06299c {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_2cxzdhqks3k3"; targetPath = "src/webview/diagram/group-placement.ts"; targetSymbol = "src/webview/diagram/group-placement"; }
    }
    allocation a_e_6wpgka5yztx6_f8369230 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_2txwfrvys5bp"; targetPath = "src/webview/diagram/layout-strategies.ts"; targetSymbol = "src/webview/diagram/layout-strategies"; }
    }
    allocation a_e_6wpgka5yztx6_7200af24 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_35f8zn06p8pk"; targetPath = "src/webview/diagram/geometry.ts"; targetSymbol = "src/webview/diagram/geometry"; }
    }
    allocation a_e_6wpgka5yztx6_9f927ac4 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_awyqj44cq8yn"; targetPath = "src/webview/diagram/layout-lines.ts"; targetSymbol = "src/webview/diagram/layout-lines"; }
    }
    allocation a_e_6wpgka5yztx6_ded58fc8 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_fr5dhq4jzw74"; targetPath = "src/webview/diagram/layout-size.ts"; targetSymbol = "src/webview/diagram/layout-size"; }
    }
    allocation a_e_6wpgka5yztx6_934a9760 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_hxxpd37kp1xv"; targetPath = "src/webview/diagram/group-hulls.ts"; targetSymbol = "src/webview/diagram/group-hulls"; }
    }
    allocation a_e_6wpgka5yztx6_38e4a820 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_hyssa7z7yy9w"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout"; }
    }
    allocation a_e_6wpgka5yztx6_55f19468 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_j3v2tjc5yg8m"; targetPath = "src/webview/diagram/swimlanes.ts"; targetSymbol = "src/webview/diagram/swimlanes"; }
    }
    allocation a_e_6wpgka5yztx6_02d03a10 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_n41qnswtmchj"; targetPath = "src/diagram/lane-plan.ts"; targetSymbol = "src/diagram/lane-plan"; }
    }
    allocation a_e_6wpgka5yztx6_fc9a0582 {
        @Allocation { source = "e_6wpgka5yztx6"; target = "e_nhkh3wn98ky8"; targetPath = "src/webview/diagram/layout-score.ts"; targetSymbol = "src/webview/diagram/layout-score"; }
    }
    allocation a_e_6x56nc4r7b5z_2f4fd6b2 {
        @Allocation { source = "e_6x56nc4r7b5z"; target = "e_ssy7jpvww6nr"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools::call"; }
    }
    allocation a_e_6ypa0crdxy7m_927ec3ec {
        @Allocation { source = "e_6ypa0crdxy7m"; target = "e_sthtber2g1mx"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_7066yz9cwfs8_adc79d9e {
        @Allocation { source = "e_7066yz9cwfs8"; target = "e_ncbma63qbsq0"; targetPath = "crates/sysml-physical/src/extract/mod.rs"; targetSymbol = "crates::sysml-physical::extract"; }
    }
    allocation a_e_70pf7kr6r9jq_602c450a {
        @Allocation { source = "e_70pf7kr6r9jq"; target = "e_r34xmrw190ys"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read::call"; }
    }
    allocation a_e_73r1a0e6najz_d8869908 {
        @Allocation { source = "e_73r1a0e6najz"; target = "e_x7xt4vt2nmaz"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands"; }
    }
    allocation a_e_744bzjfby5mh_f4f30495 {
        @Allocation { source = "e_744bzjfby5mh"; target = "e_pmzp54w2461b"; targetPath = "crates/sysml-physical/src/alloc.rs"; targetSymbol = "crates::sysml-physical::alloc"; }
    }
    allocation a_e_75hzs3xjbfhx_160b1666 {
        @Allocation { source = "e_75hzs3xjbfhx"; target = "e_f232etm9n6td"; targetPath = "src/webview/diagram/export-map.ts"; targetSymbol = "src/webview/diagram/export-map"; }
    }
    allocation a_e_77wmp3m101rm_42ebe07f {
        @Allocation { source = "e_77wmp3m101rm"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_78frm9w6hfcp_b259fc87 {
        @Allocation { source = "e_78frm9w6hfcp"; target = "e_fhkjkgjrz6k9"; targetPath = "crates/sysml-core/src/parser/mod.rs"; targetSymbol = "crates::sysml-core::parser::parse"; }
    }
    allocation a_e_78m97vga0xha_eb0bd847 {
        @Allocation { source = "e_78m97vga0xha"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_78m97vga0xha_a74eae18 {
        @Allocation { source = "e_78m97vga0xha"; target = "e_4cmdg1d2nfgz"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_78m97vga0xha_57019d4c {
        @Allocation { source = "e_78m97vga0xha"; target = "e_hp9r4ad2ayhb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_791n34yw77ef_ce27806a {
        @Allocation { source = "e_791n34yw77ef"; targetGlob = "src/client/disk-change-notice**"; }
    }
    allocation a_e_791n34yw77ef_fc1af07e {
        @Allocation { source = "e_791n34yw77ef"; targetGlob = "src/client/sync-open-documents**"; }
    }
    allocation a_e_791n34yw77ef_603e1024 {
        @Allocation { source = "e_791n34yw77ef"; target = "e_7aqkjzfkrf6w"; targetPath = "src/client/project-gate.ts"; targetSymbol = "src/client/project-gate"; }
    }
    allocation a_e_791n34yw77ef_95f2e2b0 {
        @Allocation { source = "e_791n34yw77ef"; target = "e_dnbv3zvswre5"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_7972c4hvjfbw_3379f538 {
        @Allocation { source = "e_7972c4hvjfbw"; target = "e_kvv63tw5faer"; targetPath = "crates/sysml-core/src/diagram/migrate.rs"; targetSymbol = "crates::sysml-core::diagram::migrate"; }
    }
    allocation a_e_7b5e2gszdb23_96348ed4 {
        @Allocation { source = "e_7b5e2gszdb23"; target = "e_02dsaec0zabr"; targetPath = "src/webview/requirements/doc-menu.ts"; targetSymbol = "src/webview/requirements/doc-menu"; }
    }
    allocation a_e_7b5e2gszdb23_0bf9b9b2 {
        @Allocation { source = "e_7b5e2gszdb23"; target = "e_11ztwy098322"; targetPath = "src/webview/requirements/focus.ts"; targetSymbol = "src/webview/requirements/focus"; }
    }
    allocation a_e_7b5e2gszdb23_ef8763de {
        @Allocation { source = "e_7b5e2gszdb23"; target = "e_anhepvaaxpz0"; targetPath = "src/webview/requirements/selection.ts"; targetSymbol = "src/webview/requirements/selection"; }
    }
    allocation a_e_7b5e2gszdb23_c88e4680 {
        @Allocation { source = "e_7b5e2gszdb23"; target = "e_rnr7gnsae44v"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_7e4df8xmngt6_a5e50ce1 {
        @Allocation { source = "e_7e4df8xmngt6"; target = "e_dk1nafwkbr1k"; targetPath = "crates/sysml-physical/src/tools.rs"; targetSymbol = "crates::sysml-physical::tools::call"; }
    }
    allocation a_e_7e8j43pn6ard_b53a3010 {
        @Allocation { source = "e_7e8j43pn6ard"; target = "e_vpmp53bfemkd"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout#layoutDiagram"; }
    }
    allocation a_e_7f0xr99w1kjg_b0ebeabe {
        @Allocation { source = "e_7f0xr99w1kjg"; target = "e_ns7b9ch2b972"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_7j5h38b447yr_e1d38ed8 {
        @Allocation { source = "e_7j5h38b447yr"; target = "e_j79kpe1dmk5e"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::run"; }
    }
    allocation a_e_7jttq503qnec_abd2c2d4 {
        @Allocation { source = "e_7jttq503qnec"; target = "e_g0z9gzy1twwq"; targetPath = "src/markdown/preview.ts"; targetSymbol = "src/markdown/preview"; }
    }
    allocation a_e_7k8y4pfcjr5j_eacce720 {
        @Allocation { source = "e_7k8y4pfcjr5j"; target = "e_akv2rk055kvz"; targetPath = "src/dodaf/plan.ts"; targetSymbol = "src/dodaf/plan"; }
    }
    allocation a_e_7k8y4pfcjr5j_bb2ec358 {
        @Allocation { source = "e_7k8y4pfcjr5j"; target = "e_ebeagsnjbxvs"; targetPath = "src/dodaf/structure.ts"; targetSymbol = "src/dodaf/structure"; }
    }
    allocation a_e_7k8y4pfcjr5j_b77b67f6 {
        @Allocation { source = "e_7k8y4pfcjr5j"; target = "e_fcrnc65n4p41"; targetPath = "src/dodaf/allocation.ts"; targetSymbol = "src/dodaf/allocation"; }
    }
    allocation a_e_7k8y4pfcjr5j_e1cd1f00 {
        @Allocation { source = "e_7k8y4pfcjr5j"; target = "e_g2qes8bx8vn1"; targetPath = "src/dodaf/checks.ts"; targetSymbol = "src/dodaf/checks"; }
    }
    allocation a_e_7k8y4pfcjr5j_03f98110 {
        @Allocation { source = "e_7k8y4pfcjr5j"; target = "e_h0gwka002faf"; targetPath = "src/dodaf/diagram-builds.ts"; targetSymbol = "src/dodaf/diagram-builds"; }
    }
    allocation a_e_7k8y4pfcjr5j_67c2efa8 {
        @Allocation { source = "e_7k8y4pfcjr5j"; target = "e_vjm29p3bjgwr"; targetPath = "src/dodaf/mapping.ts"; targetSymbol = "src/dodaf/mapping"; }
    }
    allocation a_e_7qxgz0ckxj01_be345300 {
        @Allocation { source = "e_7qxgz0ckxj01"; target = "e_shyvn7yabsyj"; targetPath = "src/tree/create-relationship.ts"; targetSymbol = "src/tree/create-relationship"; }
    }
    allocation a_e_7r4g99j4w5fg_366c84a2 {
        @Allocation { source = "e_7r4g99j4w5fg"; target = "e_rzzpcqmwtq71"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands#registerRequirementsCommands"; }
    }
    allocation a_e_7ty1knj3rnf2_42ebe07f {
        @Allocation { source = "e_7ty1knj3rnf2"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_8098fr5yq03z_17ca6178 {
        @Allocation { source = "e_8098fr5yq03z"; target = "e_1pj4tzp110j6"; targetPath = "src/requirements/view-model.ts"; targetSymbol = "src/requirements/view-model"; }
    }
    allocation a_e_8098fr5yq03z_831a0b40 {
        @Allocation { source = "e_8098fr5yq03z"; target = "e_6ep2gv1jhhk5"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_8098fr5yq03z_8519119c {
        @Allocation { source = "e_8098fr5yq03z"; target = "e_c5157j4jkfxj"; targetPath = "src/requirements/controller.ts"; targetSymbol = "src/requirements/controller"; }
    }
    allocation a_e_8098fr5yq03z_7d3fcfbc {
        @Allocation { source = "e_8098fr5yq03z"; target = "e_h4046wfr5vmg"; targetPath = "src/requirements/intent-guard.ts"; targetSymbol = "src/requirements/intent-guard"; }
    }
    allocation a_e_8098fr5yq03z_d5233fcc {
        @Allocation { source = "e_8098fr5yq03z"; target = "e_hjnqen1xw2qk"; targetPath = "src/requirements/protocol.ts"; targetSymbol = "src/requirements/protocol"; }
    }
    allocation a_e_8098fr5yq03z_fb73d348 {
        @Allocation { source = "e_8098fr5yq03z"; target = "e_vy7pkzdp355c"; targetPath = "src/requirements/layout.ts"; targetSymbol = "src/requirements/layout"; }
    }
    allocation a_e_87eatm0qt9yk_f8ff985c {
        @Allocation { source = "e_87eatm0qt9yk"; target = "e_8acq0p1rd8ph"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_87nkh3ds0pbw_1d99d08e {
        @Allocation { source = "e_87nkh3ds0pbw"; target = "e_by5jz1cs34r6"; targetPath = "crates/sysml-core/src/edit/connect.rs"; targetSymbol = "crates::sysml-core::edit::connect"; }
    }
    allocation a_e_87nkh3ds0pbw_39515016 {
        @Allocation { source = "e_87nkh3ds0pbw"; target = "e_t4xrvyx0rmeq"; targetPath = "crates/sysml-core/src/edit/kinds.rs"; targetSymbol = "crates::sysml-core::edit::kinds"; }
    }
    allocation a_e_8qjr2esg8nng_f6930e8e {
        @Allocation { source = "e_8qjr2esg8nng"; target = "e_z5aadkk42bfx"; targetPath = "crates/sysml-core/src/diagram/mod.rs"; targetSymbol = "crates::sysml-core::diagram::read"; }
    }
    allocation a_e_8s5eytd8kt4w_d189cd9f {
        @Allocation { source = "e_8s5eytd8kt4w"; target = "e_8bsjpyxqrqy8"; targetPath = "crates/sysml-core/src/glob.rs"; targetSymbol = "crates::sysml-core::glob"; }
    }
    allocation a_e_8te4fn2a4z28_15951f77 {
        @Allocation { source = "e_8te4fn2a4z28"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_8xjymwdmbjyk_23108e47 {
        @Allocation { source = "e_8xjymwdmbjyk"; target = "e_kv1ky9acpzan"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_8xw618736qvn_ca641c40 {
        @Allocation { source = "e_8xw618736qvn"; target = "e_rrd6g35wjhe5"; targetPath = "src/tree/properties-view.ts"; targetSymbol = "src/tree/properties-view"; }
    }
    allocation a_e_8yaxcfanq7vt_0f62d427 {
        @Allocation { source = "e_8yaxcfanq7vt"; target = "e_qf38pc3vbdsb"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery"; }
    }
    allocation a_e_915zgcspmt0k_ac5771e5 {
        @Allocation { source = "e_915zgcspmt0k"; target = "e_bzgcz1cwvfvq"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids"; }
    }
    allocation a_e_91sepgdrb8z3_3abd84b2 {
        @Allocation { source = "e_91sepgdrb8z3"; target = "e_styg52whhzzh"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_93b1zyakyw69_6c6f29e4 {
        @Allocation { source = "e_93b1zyakyw69"; target = "e_1b8vaybnwdw2"; targetPath = "crates/sysml-core/src/edit/nest.rs"; targetSymbol = "crates::sysml-core::edit::nest"; }
    }
    allocation a_e_93b1zyakyw69_5d62ad8c {
        @Allocation { source = "e_93b1zyakyw69"; target = "e_3erdg676v6pz"; targetPath = "crates/sysml-core/src/edit/add_member.rs"; targetSymbol = "crates::sysml-core::edit::add_member"; }
    }
    allocation a_e_93b1zyakyw69_afc87fd2 {
        @Allocation { source = "e_93b1zyakyw69"; target = "e_atbm3vhz9vkg"; targetPath = "crates/sysml-core/src/edit/delete.rs"; targetSymbol = "crates::sysml-core::edit::delete"; }
    }
    allocation a_e_93b1zyakyw69_9373f7e6 {
        @Allocation { source = "e_93b1zyakyw69"; target = "e_dsftjnhrykd7"; targetPath = "crates/sysml-core/src/edit/add_element.rs"; targetSymbol = "crates::sysml-core::edit::add_element"; }
    }
    allocation a_e_93b1zyakyw69_6f634e26 {
        @Allocation { source = "e_93b1zyakyw69"; target = "e_f9wzm8k84chd"; targetPath = "crates/sysml-core/src/edit/insert.rs"; targetSymbol = "crates::sysml-core::edit::insert"; }
    }
    allocation a_e_93b1zyakyw69_6a0fb616 {
        @Allocation { source = "e_93b1zyakyw69"; target = "e_g176sd4d5ead"; targetPath = "crates/sysml-core/src/edit/move_member.rs"; targetSymbol = "crates::sysml-core::edit::move_member"; }
    }
    allocation a_e_93b1zyakyw69_8a638262 {
        @Allocation { source = "e_93b1zyakyw69"; target = "e_ngvx4t8v65vj"; targetPath = "crates/sysml-core/src/edit/duplicate.rs"; targetSymbol = "crates::sysml-core::edit::duplicate"; }
    }
    allocation a_e_95pb7xeansvv_75176c7e {
        @Allocation { source = "e_95pb7xeansvv"; target = "e_4rj7pcceb5nk"; targetPath = "crates/sysml-core/src/edit/export_package.rs"; targetSymbol = "crates::sysml-core::edit::export_package"; }
    }
    allocation a_e_95sadk20pd1j_0c5aa883 {
        @Allocation { source = "e_95sadk20pd1j"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_9db9frecn5dh_8d2004e3 {
        @Allocation { source = "e_9db9frecn5dh"; target = "e_1fz3gkwzbezg"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_9dcfehws726x_ddf0ea38 {
        @Allocation { source = "e_9dcfehws726x"; target = "e_ptwxww0h7frm"; targetPath = "crates/sysml-core/src/edit/find_replace.rs"; targetSymbol = "crates::sysml-core::edit::find_replace"; }
    }
    allocation a_e_9exj1zx9cd0s_086e5475 {
        @Allocation { source = "e_9exj1zx9cd0s"; target = "e_qnd6sq4sns5c"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_9ffm39yt3trs_48c97aa8 {
        @Allocation { source = "e_9ffm39yt3trs"; target = "e_fb6med0p9d2w"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_9fxr1h7je98h_bf2590cc {
        @Allocation { source = "e_9fxr1h7je98h"; target = "e_xxg7hvqsm6qr"; targetPath = "src/webview/requirements/matrix-view.ts"; targetSymbol = "src/webview/requirements/matrix-view"; }
    }
    allocation a_e_9gvvq987278v_e3b59839 {
        @Allocation { source = "e_9gvvq987278v"; target = "e_4nbaf6pbch9a"; targetPath = "crates/sysml-core/src/syntax_kind.rs"; targetSymbol = "crates::sysml-core::syntax_kind"; }
    }
    allocation a_e_9gvvq987278v_ed626191 {
        @Allocation { source = "e_9gvvq987278v"; target = "e_a2arthxn49z0"; targetPath = "crates/sysml-core/src/lexer.rs"; targetSymbol = "crates::sysml-core::lexer"; }
    }
    allocation a_e_9j9megqkkxqe_c5b1f1a0 {
        @Allocation { source = "e_9j9megqkkxqe"; target = "e_4erc62zzd4yy"; targetPath = "src/mcp/tool-contract.ts"; targetSymbol = "src/mcp/tool-contract"; }
    }
    allocation a_e_9j9megqkkxqe_d2b1e408 {
        @Allocation { source = "e_9j9megqkkxqe"; target = "e_qkfj2rm7gwrf"; targetPath = "src/mcp/server.ts"; targetSymbol = "src/mcp/server"; }
    }
    allocation a_e_9m3kbh1eagw9_ebe7c0e9 {
        @Allocation { source = "e_9m3kbh1eagw9"; target = "e_r14dtsztzsa0"; targetPath = "crates/sysml-core/src/cache.rs"; targetSymbol = "crates::sysml-core::cache"; }
    }
    allocation a_e_9sjhtmygwdda_aa52ffa0 {
        @Allocation { source = "e_9sjhtmygwdda"; target = "e_4dm4r197v3qe"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands"; }
    }
    allocation a_e_9t6sy2n4y9sr_69aa844c {
        @Allocation { source = "e_9t6sy2n4y9sr"; target = "e_726m9gn6g9t8"; targetPath = "src/tree/new-entry-flow.ts"; targetSymbol = "src/tree/new-entry-flow"; }
    }
    allocation a_e_9vbe88tjthee_e4805c0f {
        @Allocation { source = "e_9vbe88tjthee"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_9vbe88tjthee_642870e0 {
        @Allocation { source = "e_9vbe88tjthee"; target = "e_v9rp3mdmnadr"; targetPath = "src/agent-ui-driver.ts"; targetSymbol = "src/agent-ui-driver"; }
    }
    allocation a_e_a3d10v75f00k_c5b1f1a0 {
        @Allocation { source = "e_a3d10v75f00k"; target = "e_4erc62zzd4yy"; targetPath = "src/mcp/tool-contract.ts"; targetSymbol = "src/mcp/tool-contract"; }
    }
    allocation a_e_a3d10v75f00k_a3e53e78 {
        @Allocation { source = "e_a3d10v75f00k"; target = "e_r6trfyepa5kt"; targetPath = "scripts/generate-manifest.ts"; targetSymbol = "scripts/generate-manifest"; }
    }
    allocation a_e_a3d10v75f00k_552b9ba0 {
        @Allocation { source = "e_a3d10v75f00k"; target = "e_v9s4m75ccjeb"; targetPath = "scripts/generate-skills.ts"; targetSymbol = "scripts/generate-skills"; }
    }
    allocation a_e_a3vvr6512hfj_42ebe07f {
        @Allocation { source = "e_a3vvr6512hfj"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_a5x4dh0td37z_ca697320 {
        @Allocation { source = "e_a5x4dh0td37z"; target = "e_06ed4x2bcjea"; targetPath = "src/tree/new-entry.ts"; targetSymbol = "src/tree/new-entry"; }
    }
    allocation a_e_a5x4dh0td37z_69aa844c {
        @Allocation { source = "e_a5x4dh0td37z"; target = "e_726m9gn6g9t8"; targetPath = "src/tree/new-entry-flow.ts"; targetSymbol = "src/tree/new-entry-flow"; }
    }
    allocation a_e_a5x4dh0td37z_ba8762e0 {
        @Allocation { source = "e_a5x4dh0td37z"; target = "e_9xhemh4rpt05"; targetPath = "src/tree/templates.ts"; targetSymbol = "src/tree/templates"; }
    }
    allocation a_e_a5x4dh0td37z_18dc5950 {
        @Allocation { source = "e_a5x4dh0td37z"; target = "e_zsra9s35tek3"; targetPath = "src/tree/library-commands.ts"; targetSymbol = "src/tree/library-commands"; }
    }
    allocation a_e_a8vayrjdmcy5_42ebe07f {
        @Allocation { source = "e_a8vayrjdmcy5"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_ab6y2ez1r8ad_15951f77 {
        @Allocation { source = "e_ab6y2ez1r8ad"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_ae7xyqj04tw1_00ae5db8 {
        @Allocation { source = "e_ae7xyqj04tw1"; target = "e_gysw5ge5sdtv"; targetPath = "src/model-service/undo.ts"; targetSymbol = "src/model-service/undo"; }
    }
    allocation a_e_afjgmq46nx79_e1d38ed8 {
        @Allocation { source = "e_afjgmq46nx79"; target = "e_j79kpe1dmk5e"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::run"; }
    }
    allocation a_e_ags6qg64yyeh_f82b2914 {
        @Allocation { source = "e_ags6qg64yyeh"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_ahex6dpghzd2_c51d5d98 {
        @Allocation { source = "e_ahex6dpghzd2"; target = "e_49day07cz0hx"; targetPath = "src/tree/filters.ts"; targetSymbol = "src/tree/filters"; }
    }
    allocation a_e_ahex6dpghzd2_7bb15830 {
        @Allocation { source = "e_ahex6dpghzd2"; target = "e_4k25jp7rb4e3"; targetPath = "src/tree/project-roots.ts"; targetSymbol = "src/tree/project-roots"; }
    }
    allocation a_e_ahex6dpghzd2_1b2b20b8 {
        @Allocation { source = "e_ahex6dpghzd2"; target = "e_9fhhahr55zps"; targetPath = "src/tree/symbols.ts"; targetSymbol = "src/tree/symbols"; }
    }
    allocation a_e_ahex6dpghzd2_61b790a0 {
        @Allocation { source = "e_ahex6dpghzd2"; target = "e_dacnwkphs9n4"; targetPath = "src/tree/related.ts"; targetSymbol = "src/tree/related"; }
    }
    allocation a_e_ahex6dpghzd2_45ee5cce {
        @Allocation { source = "e_ahex6dpghzd2"; target = "e_wq3ydsq74scn"; targetPath = "src/tree/options.ts"; targetSymbol = "src/tree/options"; }
    }
    allocation a_e_ahex6dpghzd2_a24b5b6c {
        @Allocation { source = "e_ahex6dpghzd2"; target = "e_ykthvm4xqz7z"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model"; }
    }
    allocation a_e_ahq8mhn43ysz_3abd84b2 {
        @Allocation { source = "e_ahq8mhn43ysz"; target = "e_styg52whhzzh"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_aj7ywrh1s004_dd7e97dc {
        @Allocation { source = "e_aj7ywrh1s004"; target = "e_0088vf1dsxb0"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename"; }
    }
    allocation a_e_aj7ywrh1s004_8c2605a6 {
        @Allocation { source = "e_aj7ywrh1s004"; target = "e_2nyyt0em6089"; targetPath = "crates/sysml-core/src/edit/repair.rs"; targetSymbol = "crates::sysml-core::edit::repair"; }
    }
    allocation a_e_aj7ywrh1s004_611fb00c {
        @Allocation { source = "e_aj7ywrh1s004"; target = "e_6yxj95jy9dse"; targetPath = "crates/sysml-core/src/edit/refs.rs"; targetSymbol = "crates::sysml-core::edit::refs"; }
    }
    allocation a_e_aj7ywrh1s004_8731748e {
        @Allocation { source = "e_aj7ywrh1s004"; target = "e_f0mbgsqqfkdw"; targetPath = "crates/sysml-core/src/edit/refscan.rs"; targetSymbol = "crates::sysml-core::edit::refscan"; }
    }
    allocation a_e_ar755npccwa8_dd032d5a {
        @Allocation { source = "e_ar755npccwa8"; target = "e_930vnnxsejqm"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools::call"; }
    }
    allocation a_e_avtt6ywptw9m_5594448c {
        @Allocation { source = "e_avtt6ywptw9m"; target = "e_63dgmndwqeqe"; targetPath = "src/mcp/bridge-main.ts"; targetSymbol = "src/mcp/bridge-main"; }
    }
    allocation a_e_avtt6ywptw9m_ea056448 {
        @Allocation { source = "e_avtt6ywptw9m"; target = "e_d0qfg83nz062"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_ax18jc84jg2s_d189cd9f {
        @Allocation { source = "e_ax18jc84jg2s"; target = "e_8bsjpyxqrqy8"; targetPath = "crates/sysml-core/src/glob.rs"; targetSymbol = "crates::sysml-core::glob"; }
    }
    allocation a_e_axgz6cyxxyn0_a5b6c40a {
        @Allocation { source = "e_axgz6cyxxyn0"; target = "e_frh2en723eyx"; targetPath = "crates/sysml-physical/src/extract/typescript.rs"; targetSymbol = "crates::sysml-physical::extract::typescript"; }
    }
    allocation a_e_az281q7sjn34_642870e0 {
        @Allocation { source = "e_az281q7sjn34"; target = "e_v9rp3mdmnadr"; targetPath = "src/agent-ui-driver.ts"; targetSymbol = "src/agent-ui-driver"; }
    }
    allocation a_e_aznca24z7njf_831a0b40 {
        @Allocation { source = "e_aznca24z7njf"; target = "e_6ep2gv1jhhk5"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_aznca24z7njf_8519119c {
        @Allocation { source = "e_aznca24z7njf"; target = "e_c5157j4jkfxj"; targetPath = "src/requirements/controller.ts"; targetSymbol = "src/requirements/controller"; }
    }
    allocation a_e_aznca24z7njf_7d3fcfbc {
        @Allocation { source = "e_aznca24z7njf"; target = "e_h4046wfr5vmg"; targetPath = "src/requirements/intent-guard.ts"; targetSymbol = "src/requirements/intent-guard"; }
    }
    allocation a_e_b0szwfzmncxs_041e5180 {
        @Allocation { source = "e_b0szwfzmncxs"; targetGlob = "src/client/documents-index**"; }
    }
    allocation a_e_b0szwfzmncxs_12ac286d {
        @Allocation { source = "e_b0szwfzmncxs"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_b0szwfzmncxs_87445e00 {
        @Allocation { source = "e_b0szwfzmncxs"; target = "e_3epe0q1mwqw2"; targetPath = "src/client/model-readers.ts"; targetSymbol = "src/client/model-readers"; }
    }
    allocation a_e_b0szwfzmncxs_0794c5f8 {
        @Allocation { source = "e_b0szwfzmncxs"; target = "e_4hh96ayycjq8"; targetPath = "src/client/model-requests.ts"; targetSymbol = "src/client/model-requests"; }
    }
    allocation a_e_b0szwfzmncxs_ed1dd434 {
        @Allocation { source = "e_b0szwfzmncxs"; target = "e_gth4rraqk639"; targetPath = "src/client/server-index.ts"; targetSymbol = "src/client/server-index"; }
    }
    allocation a_e_b1fsxq7qzd9q_ee331058 {
        @Allocation { source = "e_b1fsxq7qzd9q"; target = "e_hnn10c9456z9"; targetPath = "scripts/gallery-add.ts"; targetSymbol = "scripts/gallery-add"; }
    }
    allocation a_e_b2m5s4kf62sq_5c5a884d {
        @Allocation { source = "e_b2m5s4kf62sq"; target = "e_7xwsachc5f4e"; targetPath = "src/client/format-host.ts"; targetSymbol = "src/client/format-host#registerFormatCommands"; }
    }
    allocation a_e_b3f2sfgfx2tz_f82b2914 {
        @Allocation { source = "e_b3f2sfgfx2tz"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_b7w4m4wy0mc3_1b7790db {
        @Allocation { source = "e_b7w4m4wy0mc3"; target = "e_3016gs9f4p3s"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_b7w4m4wy0mc3_148da5a8 {
        @Allocation { source = "e_b7w4m4wy0mc3"; target = "e_jnsr6f27thqq"; targetPath = "src/client/supervisor.ts"; targetSymbol = "src/client/supervisor"; }
    }
    allocation a_e_b7w4m4wy0mc3_8cc5a3f8 {
        @Allocation { source = "e_b7w4m4wy0mc3"; target = "e_w83xpxepe54m"; targetPath = "src/client/restart-policy.ts"; targetSymbol = "src/client/restart-policy"; }
    }
    allocation a_e_b9gspywtdngj_ea251308 {
        @Allocation { source = "e_b9gspywtdngj"; target = "e_1rx9zchfnkzc"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model#buildAllFilter"; }
    }
    allocation a_e_b9gspywtdngj_31bdb51a {
        @Allocation { source = "e_b9gspywtdngj"; target = "e_2qqf20nnexgb"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model#buildDiagramFilter"; }
    }
    allocation a_e_b9gspywtdngj_de15134f {
        @Allocation { source = "e_b9gspywtdngj"; target = "e_8nw0mn4mj7ra"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model#buildElementFilter"; }
    }
    allocation a_e_b9gspywtdngj_b481ac2c {
        @Allocation { source = "e_b9gspywtdngj"; target = "e_nr5g06xpkq4r"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model#parseSearchQuery"; }
    }
    allocation a_e_bc1dksqdcj3m_84180b7d {
        @Allocation { source = "e_bc1dksqdcj3m"; target = "e_hke9s61ejhad"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_bcpczk82yw74_15951f77 {
        @Allocation { source = "e_bcpczk82yw74"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_bfdr4vwn6r4h_0a70ff88 {
        @Allocation { source = "e_bfdr4vwn6r4h"; target = "e_qmdy9sh3vb1z"; targetPath = "scripts/gallery-build.ts"; targetSymbol = "scripts/gallery-build"; }
    }
    allocation a_e_bfdr4vwn6r4h_9acd6764 {
        @Allocation { source = "e_bfdr4vwn6r4h"; target = "e_r8w68h1ze0zv"; targetPath = "scripts/gallery-lib.ts"; targetSymbol = "scripts/gallery-lib"; }
    }
    allocation a_e_bgzpem7d9dgb_a674e126 {
        @Allocation { source = "e_bgzpem7d9dgb"; target = "e_ys9xf879w8pp"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#newDiagram"; }
    }
    allocation a_e_bjdrs5562461_c2d5c868 {
        @Allocation { source = "e_bjdrs5562461"; target = "e_4sn8tbwtt73t"; targetPath = "src/webview/requirements/configurations-view.ts"; targetSymbol = "src/webview/requirements/configurations-view"; }
    }
    allocation a_e_bjkbsn63rgzr_0c2b1f8e {
        @Allocation { source = "e_bjkbsn63rgzr"; target = "e_736f1cfrby4e"; targetPath = "crates/sysml-core/src/edit/delete_impact.rs"; targetSymbol = "crates::sysml-core::edit::delete_impact"; }
    }
    allocation a_e_bk3vg1j9edhn_42ebe07f {
        @Allocation { source = "e_bk3vg1j9edhn"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_bkzamvykvqxr_42ebe07f {
        @Allocation { source = "e_bkzamvykvqxr"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_bnx8jva5cq6q_d2b1e408 {
        @Allocation { source = "e_bnx8jva5cq6q"; target = "e_qkfj2rm7gwrf"; targetPath = "src/mcp/server.ts"; targetSymbol = "src/mcp/server"; }
    }
    allocation a_e_bvn358n9j4c0_6b490b00 {
        @Allocation { source = "e_bvn358n9j4c0"; target = "e_z4p90b8zj931"; targetPath = "src/webview/diagram/sequence-layout.ts"; targetSymbol = "src/webview/diagram/sequence-layout"; }
    }
    allocation a_e_bvwz2y49tdj5_42ebe07f {
        @Allocation { source = "e_bvwz2y49tdj5"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_bzsqp8jkhqtd_f82b2914 {
        @Allocation { source = "e_bzsqp8jkhqtd"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_c0sn25pb3gen_e9dd15f7 {
        @Allocation { source = "e_c0sn25pb3gen"; target = "e_mbsag4xswhwg"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_c34ntzd9mp03_36f688bd {
        @Allocation { source = "e_c34ntzd9mp03"; target = "e_rqphv2j1hc7w"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_c3qxnsjw5g8r_54a1c11d {
        @Allocation { source = "e_c3qxnsjw5g8r"; target = "e_hx4a4b7zymjh"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_stdio"; }
    }
    allocation a_e_c41abz33y4jn_27f5d402 {
        @Allocation { source = "e_c41abz33y4jn"; target = "e_dt14jt4a8aqm"; targetPath = "src/command-events.ts"; targetSymbol = "src/command-events"; }
    }
    allocation a_e_c7hfde1w564y_4b2e1dc0 {
        @Allocation { source = "e_c7hfde1w564y"; target = "e_pkm3wywgh4kn"; targetPath = "src/webview/shared/highlight.ts"; targetSymbol = "src/webview/shared/highlight"; }
    }
    allocation a_e_c7qrjxng4vpp_c9cbfcb2 {
        @Allocation { source = "e_c7qrjxng4vpp"; target = "e_h0f8kz66t2kn"; targetPath = "scripts/check-vsix.ts"; targetSymbol = "scripts/check-vsix"; }
    }
    allocation a_e_c7v6sf7ds8x8_a44ba368 {
        @Allocation { source = "e_c7v6sf7ds8x8"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_cc7ghqy2w20a_f4f30495 {
        @Allocation { source = "e_cc7ghqy2w20a"; target = "e_pmzp54w2461b"; targetPath = "crates/sysml-physical/src/alloc.rs"; targetSymbol = "crates::sysml-physical::alloc"; }
    }
    allocation a_e_cdf0j40s934y_d0938b61 {
        @Allocation { source = "e_cdf0j40s934y"; target = "e_4pxef118yr4s"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_cdf0j40s934y_f1e6a419 {
        @Allocation { source = "e_cdf0j40s934y"; target = "e_a8a80y5cs0ck"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_cj2gs3hgew2h_a44ba368 {
        @Allocation { source = "e_cj2gs3hgew2h"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_ckmkwfgqm66k_1395fe3c {
        @Allocation { source = "e_ckmkwfgqm66k"; target = "e_2ddsc0wrxsjv"; targetPath = "crates/sysml-core/src/ids/sidecar.rs"; targetSymbol = "crates::sysml-core::ids::sidecar"; }
    }
    allocation a_e_ckmkwfgqm66k_3f9ec694 {
        @Allocation { source = "e_ckmkwfgqm66k"; target = "e_cfrn6rv9qb63"; targetPath = "crates/sysml-core/src/ids/migrate.rs"; targetSymbol = "crates::sysml-core::ids::migrate"; }
    }
    allocation a_e_cprv6ezwzjr7_42ebe07f {
        @Allocation { source = "e_cprv6ezwzjr7"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_cptbpe9p408d_8c63070d {
        @Allocation { source = "e_cptbpe9p408d"; target = "e_vxwtt5ymd51y"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::sub_command"; }
    }
    allocation a_e_cq7b1rg3q98k_602c450a {
        @Allocation { source = "e_cq7b1rg3q98k"; target = "e_r34xmrw190ys"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read::call"; }
    }
    allocation a_e_cqhjtceex8pv_062d948b {
        @Allocation { source = "e_cqhjtceex8pv"; target = "e_af4dzhytt3xj"; targetPath = "crates/sysml-core/src/pipeline.rs"; targetSymbol = "crates::sysml-core::pipeline"; }
    }
    allocation a_e_cqhjtceex8pv_449d54ef {
        @Allocation { source = "e_cqhjtceex8pv"; target = "e_bs9951pav0d9"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_cr81ezv658dm_e7d95ca0 {
        @Allocation { source = "e_cr81ezv658dm"; target = "e_075734nxt3e2"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements"; }
    }
    allocation a_e_cr81ezv658dm_9efc1766 {
        @Allocation { source = "e_cr81ezv658dm"; target = "e_wxvtrca9tmp4"; targetPath = "crates/sysml-core/src/edit/requirement_parts.rs"; targetSymbol = "crates::sysml-core::edit::requirement_parts"; }
    }
    allocation a_e_cvyzg42d21er_d0938b61 {
        @Allocation { source = "e_cvyzg42d21er"; target = "e_4pxef118yr4s"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_cwgk37azq4da_5705aa33 {
        @Allocation { source = "e_cwgk37azq4da"; targetGlob = "src/shared/**"; }
    }
    allocation a_e_cwgk37azq4da_13565400 {
        @Allocation { source = "e_cwgk37azq4da"; target = "e_6x2y0b1mdyz3"; targetPath = "src/diagram/write-file.ts"; targetSymbol = "src/diagram/write-file"; }
    }
    allocation a_e_cwgk37azq4da_10cf1b14 {
        @Allocation { source = "e_cwgk37azq4da"; target = "e_9fxre6szcd31"; targetPath = "src/shared/diagram-format.ts"; targetSymbol = "src/shared/diagram-format"; }
    }
    allocation a_e_cwgk37azq4da_26ab8304 {
        @Allocation { source = "e_cwgk37azq4da"; target = "e_f243emebd0d0"; targetPath = "src/diagram/write-uri.ts"; targetSymbol = "src/diagram/write-uri"; }
    }
    allocation a_e_cwgk37azq4da_55fd6744 {
        @Allocation { source = "e_cwgk37azq4da"; target = "e_w0kp8p3s92dc"; targetPath = "src/diagram/read-settled.ts"; targetSymbol = "src/diagram/read-settled"; }
    }
    allocation a_e_czm63n11jja4_42ebe07f {
        @Allocation { source = "e_czm63n11jja4"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_d6vbf0mc2ras_5bd646e6 {
        @Allocation { source = "e_d6vbf0mc2ras"; target = "e_8qfr8172924k"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::import"; }
    }
    allocation a_e_dex3bk251c3k_100c105d {
        @Allocation { source = "e_dex3bk251c3k"; target = "e_2b4ac25dc2rk"; targetPath = "crates/sysml-physical/src/allocate.rs"; targetSymbol = "crates::sysml-physical::allocate"; }
    }
    allocation a_e_dfbggctpdkq6_c64f07cf {
        @Allocation { source = "e_dfbggctpdkq6"; target = "e_g7dt473g9d9k"; targetPath = "crates/sysml-cli/src/help.rs"; targetSymbol = "crates::sysml-cli::help"; }
    }
    allocation a_e_dfrc6x18mpjw_42ebe07f {
        @Allocation { source = "e_dfrc6x18mpjw"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_dg2w3rj08qve_83c058c2 {
        @Allocation { source = "e_dg2w3rj08qve"; target = "e_x2nehzczfbtc"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_dhf4ybtdvjvq_95a615c6 {
        @Allocation { source = "e_dhf4ybtdvjvq"; target = "e_7zzsdk32pqnz"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_dhf4ybtdvjvq_564e7354 {
        @Allocation { source = "e_dhf4ybtdvjvq"; target = "e_ddfq629zcyqq"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session"; }
    }
    allocation a_e_dj0wa0x3fty8_42ebe07f {
        @Allocation { source = "e_dj0wa0x3fty8"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_dj4ke5kc93kb_0f62d427 {
        @Allocation { source = "e_dj4ke5kc93kb"; target = "e_qf38pc3vbdsb"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery"; }
    }
    allocation a_e_dkf0s31qe2nx_f17a3c0a {
        @Allocation { source = "e_dkf0s31qe2nx"; target = "e_5mxtettghqv3"; targetPath = "crates/sysml-core/src/model/mod.rs"; targetSymbol = "crates::sysml-core::model"; }
    }
    allocation a_e_dm3xatb9h9tt_7ad0106b {
        @Allocation { source = "e_dm3xatb9h9tt"; target = "e_zxnxmc4n7x7r"; targetPath = "src/dodaf/generate.ts"; targetSymbol = "src/dodaf/generate#generateDocument"; }
    }
    allocation a_e_dnxmg84re0x5_ddc92be2 {
        @Allocation { source = "e_dnxmg84re0x5"; target = "e_36ypvhyvwdfp"; targetPath = "src/diagram/describe.ts"; targetSymbol = "src/diagram/describe"; }
    }
    allocation a_e_dnxmg84re0x5_77ee9f20 {
        @Allocation { source = "e_dnxmg84re0x5"; target = "e_bm6ca143vkv3"; targetPath = "src/diagram/agent-guards.ts"; targetSymbol = "src/diagram/agent-guards"; }
    }
    allocation a_e_dnxmg84re0x5_97225164 {
        @Allocation { source = "e_dnxmg84re0x5"; target = "e_d87dfjg3w8x3"; targetPath = "src/diagram/agent-service.ts"; targetSymbol = "src/diagram/agent-service"; }
    }
    allocation a_e_dykdm4fr1sa7_59500f0f {
        @Allocation { source = "e_dykdm4fr1sa7"; target = "e_6915gsesbyr0"; targetPath = "crates/sysml-cli/src/args.rs"; targetSymbol = "crates::sysml-cli::args"; }
    }
    allocation a_e_dykdm4fr1sa7_f111bf96 {
        @Allocation { source = "e_dykdm4fr1sa7"; target = "e_mcfdzb4t78j3"; targetPath = "crates/sysml-cli/src/main.rs"; targetSymbol = "crates::sysml-cli"; }
    }
    allocation a_e_dyym4365dk66_3e903a1c {
        @Allocation { source = "e_dyym4365dk66"; target = "e_9g1a9tqxwm3c"; targetPath = "src/diagram/palette.ts"; targetSymbol = "src/diagram/palette"; }
    }
    allocation a_e_dyym4365dk66_5888fc34 {
        @Allocation { source = "e_dyym4365dk66"; target = "e_ff2fk64c6xdw"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create"; }
    }
    allocation a_e_dyym4365dk66_450237bc {
        @Allocation { source = "e_dyym4365dk66"; target = "e_knmrk8mbp5b2"; targetPath = "src/diagram/edits.ts"; targetSymbol = "src/diagram/edits"; }
    }
    allocation a_e_dyym4365dk66_3ac1c3c8 {
        @Allocation { source = "e_dyym4365dk66"; target = "e_qxswxgx6arh5"; targetPath = "src/diagram/new-diagram.ts"; targetSymbol = "src/diagram/new-diagram"; }
    }
    allocation a_e_dyym4365dk66_6a50e088 {
        @Allocation { source = "e_dyym4365dk66"; target = "e_rx9s7wp63cb5"; targetPath = "src/diagram/authoring.ts"; targetSymbol = "src/diagram/authoring"; }
    }
    allocation a_e_dyym4365dk66_2989d7d0 {
        @Allocation { source = "e_dyym4365dk66"; target = "e_stv30b45xwxy"; targetPath = "src/diagram/naming.ts"; targetSymbol = "src/diagram/naming"; }
    }
    allocation a_e_dyym4365dk66_046621e0 {
        @Allocation { source = "e_dyym4365dk66"; target = "e_wwvbh2kzx9vr"; targetPath = "src/diagram/clipboard.ts"; targetSymbol = "src/diagram/clipboard"; }
    }
    allocation a_e_e0pna33kbn1y_d7193c6e {
        @Allocation { source = "e_e0pna33kbn1y"; target = "e_7a33spmp9pdt"; targetPath = "crates/sysml-core/src/edit/variability.rs"; targetSymbol = "crates::sysml-core::edit::variability"; }
    }
    allocation a_e_e4hq9fn7nj14_0bfaaa41 {
        @Allocation { source = "e_e4hq9fn7nj14"; target = "e_j6kmp68jarak"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_eddqjh8zkwc8_c88e4680 {
        @Allocation { source = "e_eddqjh8zkwc8"; target = "e_rnr7gnsae44v"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_edfv8r22qtfn_91cc147f {
        @Allocation { source = "e_edfv8r22qtfn"; target = "e_b3079pafk09q"; targetPath = "crates/sysml-core/src/snapshot.rs"; targetSymbol = "crates::sysml-core::snapshot"; }
    }
    allocation a_e_edfv8r22qtfn_9012265d {
        @Allocation { source = "e_edfv8r22qtfn"; target = "e_qjdfhdejmgrx"; targetPath = "crates/sysml-core/src/snapshot_codec.rs"; targetSymbol = "crates::sysml-core::snapshot_codec"; }
    }
    allocation a_e_ehzm1j2waez6_cf1b6cb4 {
        @Allocation { source = "e_ehzm1j2waez6"; target = "e_anggsdfqbdqa"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit::plan_json"; }
    }
    allocation a_e_ejhz64m5zsg9_8dbbd078 {
        @Allocation { source = "e_ejhz64m5zsg9"; target = "e_hy42807j3xfe"; targetPath = "src/extension.ts"; targetSymbol = "src/extension#activate"; }
    }
    allocation a_e_ekc6djkpyykn_91ea50b7 {
        @Allocation { source = "e_ekc6djkpyykn"; target = "e_3d6kfggqj4tz"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs"; }
    }
    allocation a_e_enwq34zax988_42ebe07f {
        @Allocation { source = "e_enwq34zax988"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_eprqr1rk1ss8_42ebe07f {
        @Allocation { source = "e_eprqr1rk1ss8"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_eqme1t5drkg4_3b77e104 {
        @Allocation { source = "e_eqme1t5drkg4"; target = "e_200v3kqm102j"; targetPath = "src/requirements/relations.ts"; targetSymbol = "src/requirements/relations"; }
    }
    allocation a_e_eqme1t5drkg4_f404487e {
        @Allocation { source = "e_eqme1t5drkg4"; target = "e_4syjd4t64ca9"; targetPath = "src/requirements/queries.ts"; targetSymbol = "src/requirements/queries"; }
    }
    allocation a_e_eqme1t5drkg4_df24f020 {
        @Allocation { source = "e_eqme1t5drkg4"; target = "e_avakm7vzajaj"; targetPath = "src/requirements/document-model.ts"; targetSymbol = "src/requirements/document-model"; }
    }
    allocation a_e_eqme1t5drkg4_14b6b1b8 {
        @Allocation { source = "e_eqme1t5drkg4"; target = "e_fg9d75gqekxs"; targetPath = "src/requirements/markdown.ts"; targetSymbol = "src/requirements/markdown"; }
    }
    allocation a_e_eqme1t5drkg4_e3a94e0c {
        @Allocation { source = "e_eqme1t5drkg4"; target = "e_m1c7t0q3fjzq"; targetPath = "src/requirements/document-markdown.ts"; targetSymbol = "src/requirements/document-markdown"; }
    }
    allocation a_e_eqme1t5drkg4_814b8b98 {
        @Allocation { source = "e_eqme1t5drkg4"; target = "e_qhe6ejmht9vk"; targetPath = "src/requirements/gaps.ts"; targetSymbol = "src/requirements/gaps"; }
    }
    allocation a_e_evzkpayzbqf4_c1a7b9aa {
        @Allocation { source = "e_evzkpayzbqf4"; target = "e_fss19s9n5ebd"; targetPath = "crates/sysml-core/src/ids/mod.rs"; targetSymbol = "crates::sysml-core::ids"; }
    }
    allocation a_e_evzkpayzbqf4_5ab046e0 {
        @Allocation { source = "e_evzkpayzbqf4"; target = "e_g1jhc12bx1h1"; targetPath = "crates/sysml-core/src/ids/live.rs"; targetSymbol = "crates::sysml-core::ids::live"; }
    }
    allocation a_e_f0y1s8v7gtyh_42ebe07f {
        @Allocation { source = "e_f0y1s8v7gtyh"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_f3hx5d4v8pzk_15951f77 {
        @Allocation { source = "e_f3hx5d4v8pzk"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_f4t0tdckhh78_15951f77 {
        @Allocation { source = "e_f4t0tdckhh78"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_f5b56z8c60w5_b7b97928 {
        @Allocation { source = "e_f5b56z8c60w5"; target = "e_8md3rsjetn44"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd::run"; }
    }
    allocation a_e_fb86zn46wphe_1b9e1adf {
        @Allocation { source = "e_fb86zn46wphe"; target = "e_gvc5n5xjvb20"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope"; }
    }
    allocation a_e_fh3earsz48a9_42ebe07f {
        @Allocation { source = "e_fh3earsz48a9"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_fk1wwq7t562k_4290faa7 {
        @Allocation { source = "e_fk1wwq7t562k"; target = "e_65cdyvwgx92g"; targetPath = "src/client/project-commands.ts"; targetSymbol = "src/client/project-commands#registerProjectCommands"; }
    }
    allocation a_e_fk5njtsstzjf_42ebe07f {
        @Allocation { source = "e_fk5njtsstzjf"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_fmtzp3c04k76_2cca24ee {
        @Allocation { source = "e_fmtzp3c04k76"; target = "e_23aghy8se4qw"; targetPath = "crates/sysml-cli/src/query_cmd.rs"; targetSymbol = "crates::sysml-cli::query_cmd::run"; }
    }
    allocation a_e_fnan3skgw87z_15951f77 {
        @Allocation { source = "e_fnan3skgw87z"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_frmrv6javpn9_8f134284 {
        @Allocation { source = "e_frmrv6javpn9"; target = "e_n62d21qqzk3v"; targetPath = "src/client/reverse-requests.ts"; targetSymbol = "src/client/reverse-requests"; }
    }
    allocation a_e_fs8970qnpjva_d0938b61 {
        @Allocation { source = "e_fs8970qnpjva"; target = "e_4pxef118yr4s"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_fv5vvzk20f2q_921c86f4 {
        @Allocation { source = "e_fv5vvzk20f2q"; target = "e_k5xjvey6q052"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd::serve_stdio"; }
    }
    allocation a_e_fwt4v1z1xm90_c64f07cf {
        @Allocation { source = "e_fwt4v1z1xm90"; target = "e_g7dt473g9d9k"; targetPath = "crates/sysml-cli/src/help.rs"; targetSymbol = "crates::sysml-cli::help"; }
    }
    allocation a_e_fy09nzhwqxrp_14b7de24 {
        @Allocation { source = "e_fy09nzhwqxrp"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_g3nt0f82gh1p_42ebe07f {
        @Allocation { source = "e_g3nt0f82gh1p"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_g589121qxj8c_79e28010 {
        @Allocation { source = "e_g589121qxj8c"; target = "e_jfqdtb97tzvd"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::run"; }
    }
    allocation a_e_g5xanywkftx7_494f0f78 {
        @Allocation { source = "e_g5xanywkftx7"; target = "e_13tpq1h8dk4k"; targetPath = "src/diagram/group-commands.ts"; targetSymbol = "src/diagram/group-commands"; }
    }
    allocation a_e_g5xanywkftx7_354191e4 {
        @Allocation { source = "e_g5xanywkftx7"; target = "e_4pmhvay1b74n"; targetPath = "src/diagram/groups.ts"; targetSymbol = "src/diagram/groups"; }
    }
    allocation a_e_g5xanywkftx7_1f07f298 {
        @Allocation { source = "e_g5xanywkftx7"; target = "e_7a1zzjrecv6e"; targetPath = "src/diagram/visibility-commands.ts"; targetSymbol = "src/diagram/visibility-commands"; }
    }
    allocation a_e_g5xanywkftx7_d93ed85c {
        @Allocation { source = "e_g5xanywkftx7"; target = "e_9h1z95shynkh"; targetPath = "src/diagram/style.ts"; targetSymbol = "src/diagram/style"; }
    }
    allocation a_e_g5xanywkftx7_107296d8 {
        @Allocation { source = "e_g5xanywkftx7"; target = "e_mejqd0mq2hy4"; targetPath = "src/diagram/visibility.ts"; targetSymbol = "src/diagram/visibility"; }
    }
    allocation a_e_g5xanywkftx7_01af76a0 {
        @Allocation { source = "e_g5xanywkftx7"; target = "e_w39e4xf70fp8"; targetPath = "src/diagram/style-commands.ts"; targetSymbol = "src/diagram/style-commands"; }
    }
    allocation a_e_g6dj2qvh580s_8dbbd078 {
        @Allocation { source = "e_g6dj2qvh580s"; target = "e_hy42807j3xfe"; targetPath = "src/extension.ts"; targetSymbol = "src/extension#activate"; }
    }
    allocation a_e_g7g9s1rmmscx_8c63070d {
        @Allocation { source = "e_g7g9s1rmmscx"; target = "e_vxwtt5ymd51y"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::sub_command"; }
    }
    allocation a_e_gfdfp6z88js1_ee331058 {
        @Allocation { source = "e_gfdfp6z88js1"; target = "e_hnn10c9456z9"; targetPath = "scripts/gallery-add.ts"; targetSymbol = "scripts/gallery-add"; }
    }
    allocation a_e_gr2kfmk211af_0d7e71b6 {
        @Allocation { source = "e_gr2kfmk211af"; target = "e_sx9ssryr0921"; targetPath = "crates/sysml-core/src/ids/reconcile.rs"; targetSymbol = "crates::sysml-core::ids::reconcile"; }
    }
    allocation a_e_grhaed0hf4kp_be345300 {
        @Allocation { source = "e_grhaed0hf4kp"; target = "e_shyvn7yabsyj"; targetPath = "src/tree/create-relationship.ts"; targetSymbol = "src/tree/create-relationship"; }
    }
    allocation a_e_gvjk71yqjqnn_1957be28 {
        @Allocation { source = "e_gvjk71yqjqnn"; target = "e_gtbe0h2xd1yz"; targetPath = "crates/sysml-core/src/tools/write.rs"; targetSymbol = "crates::sysml-core::tools::write::call"; }
    }
    allocation a_e_gx2nwn362pvn_95f2e2b0 {
        @Allocation { source = "e_gx2nwn362pvn"; target = "e_dnbv3zvswre5"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_gy73n2d8q23v_6b0186fc {
        @Allocation { source = "e_gy73n2d8q23v"; target = "e_gfp5maekvtxd"; targetPath = "src/requirements/configurations.ts"; targetSymbol = "src/requirements/configurations"; }
    }
    allocation a_e_h31gvptbmkn6_740ef3f8 {
        @Allocation { source = "e_h31gvptbmkn6"; target = "e_2ght2frv199p"; targetPath = "scripts/package-targets.ts"; targetSymbol = "scripts/package-targets"; }
    }
    allocation a_e_h5cbbrtxjcqq_5c5a884d {
        @Allocation { source = "e_h5cbbrtxjcqq"; target = "e_7xwsachc5f4e"; targetPath = "src/client/format-host.ts"; targetSymbol = "src/client/format-host#registerFormatCommands"; }
    }
    allocation a_e_h65nk0q4rdqx_3b6e5636 {
        @Allocation { source = "e_h65nk0q4rdqx"; target = "e_1xpspz2xh99n"; targetPath = "crates/sysml-core/src/tools/requirements_model.rs"; targetSymbol = "crates::sysml-core::tools::requirements_model"; }
    }
    allocation a_e_h65nk0q4rdqx_ac3b923a {
        @Allocation { source = "e_h65nk0q4rdqx"; target = "e_93pdw0sr0jqp"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools"; }
    }
    allocation a_e_h8q5va45kj5p_16877f8d {
        @Allocation { source = "e_h8q5va45kj5p"; target = "e_tythqv6203dt"; targetPath = "crates/sysml-physical/src/tools.rs"; targetSymbol = "crates::sysml-physical::tools"; }
    }
    allocation a_e_hefqxp1d6vmd_b6cfc0b1 {
        @Allocation { source = "e_hefqxp1d6vmd"; target = "e_cvf4vcgkdknn"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_hewkbyj42mva_dbaa10d5 {
        @Allocation { source = "e_hewkbyj42mva"; target = "e_7dkstb4k1j6j"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run"; }
    }
    allocation a_e_hewkbyj42mva_1aaf7a52 {
        @Allocation { source = "e_hewkbyj42mva"; target = "e_dxztv18ppt72"; targetPath = "crates/sysml-physical/src/lib.rs"; targetSymbol = "crates::sysml-physical"; }
    }
    allocation a_e_hfcacmaa120d_91cc147f {
        @Allocation { source = "e_hfcacmaa120d"; target = "e_b3079pafk09q"; targetPath = "crates/sysml-core/src/snapshot.rs"; targetSymbol = "crates::sysml-core::snapshot"; }
    }
    allocation a_e_hfcacmaa120d_9012265d {
        @Allocation { source = "e_hfcacmaa120d"; target = "e_qjdfhdejmgrx"; targetPath = "crates/sysml-core/src/snapshot_codec.rs"; targetSymbol = "crates::sysml-core::snapshot_codec"; }
    }
    allocation a_e_hfx2s84kgcba_6a856469 {
        @Allocation { source = "e_hfx2s84kgcba"; target = "e_z74p362w94z9"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_hhr6pk6avgd0_9b776fc8 {
        @Allocation { source = "e_hhr6pk6avgd0"; target = "e_0en5mrc7kzav"; targetPath = "src/tree/templates.ts"; targetSymbol = "src/tree/templates#templateText"; }
    }
    allocation a_e_hhr6pk6avgd0_c681e4a4 {
        @Allocation { source = "e_hhr6pk6avgd0"; target = "e_6w0ebw7q5kcx"; targetPath = "src/tree/new-entry.ts"; targetSymbol = "src/tree/new-entry#validateName"; }
    }
    allocation a_e_hhr6pk6avgd0_5238e4ab {
        @Allocation { source = "e_hhr6pk6avgd0"; target = "e_9hw95bb4rrpb"; targetPath = "src/tree/templates.ts"; targetSymbol = "src/tree/templates#packageNameFor"; }
    }
    allocation a_e_hhr6pk6avgd0_2350713e {
        @Allocation { source = "e_hhr6pk6avgd0"; target = "e_k0a3hqwt3979"; targetPath = "src/tree/templates.ts"; targetSymbol = "src/tree/templates#freePackageName"; }
    }
    allocation a_e_hhr6pk6avgd0_02b7aeb6 {
        @Allocation { source = "e_hhr6pk6avgd0"; target = "e_kct3ysd06xzw"; targetPath = "src/tree/new-entry.ts"; targetSymbol = "src/tree/new-entry#newEntryTarget"; }
    }
    allocation a_e_hhr6pk6avgd0_4a43d431 {
        @Allocation { source = "e_hhr6pk6avgd0"; target = "e_na388qrb978j"; targetPath = "src/tree/new-entry.ts"; targetSymbol = "src/tree/new-entry#defaultName"; }
    }
    allocation a_e_hp8pbww7kbcz_ba2c1039 {
        @Allocation { source = "e_hp8pbww7kbcz"; target = "e_s7rbcy31gts1"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock"; }
    }
    allocation a_e_hpm03pf31rv3_42ebe07f {
        @Allocation { source = "e_hpm03pf31rv3"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_hr4z2y5q19f0_42ebe07f {
        @Allocation { source = "e_hr4z2y5q19f0"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_htp3qpg1b34h_dd032d5a {
        @Allocation { source = "e_htp3qpg1b34h"; target = "e_930vnnxsejqm"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools::call"; }
    }
    allocation a_e_hw5fvgxs5aae_3425f034 {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_0mf6hex3g953"; targetPath = "src/webview/diagram/bar.ts"; targetSymbol = "src/webview/diagram/bar"; }
    }
    allocation a_e_hw5fvgxs5aae_620cd300 {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_0mhfd9jkvn0z"; targetPath = "src/webview/diagram/routing-intents.ts"; targetSymbol = "src/webview/diagram/routing-intents"; }
    }
    allocation a_e_hw5fvgxs5aae_22848858 {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_86fs9zp72skg"; targetPath = "src/webview/diagram/line-overlap.ts"; targetSymbol = "src/webview/diagram/line-overlap"; }
    }
    allocation a_e_hw5fvgxs5aae_c71763ec {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_977hektq2r7r"; targetPath = "src/webview/diagram/auto-layout.ts"; targetSymbol = "src/webview/diagram/auto-layout"; }
    }
    allocation a_e_hw5fvgxs5aae_ea968617 {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_cqpyjyps1jvj"; targetPath = "src/webview/diagram/drawn-routes.ts"; targetSymbol = "src/webview/diagram/drawn-routes#drawnRoutes"; }
    }
    allocation a_e_hw5fvgxs5aae_d9ab0bda {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_f6vd4q00qpt1"; targetPath = "src/webview/diagram/channel-router.ts"; targetSymbol = "src/webview/diagram/channel-router"; }
    }
    allocation a_e_hw5fvgxs5aae_04c4247a {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_g618mkfh0whk"; targetPath = "src/webview/diagram/drawn-routes.ts"; targetSymbol = "src/webview/diagram/drawn-routes"; }
    }
    allocation a_e_hw5fvgxs5aae_f8176614 {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_kyz7apjxg7h0"; targetPath = "src/webview/diagram/label-on-line.ts"; targetSymbol = "src/webview/diagram/label-on-line"; }
    }
    allocation a_e_hw5fvgxs5aae_5180f020 {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_pd0ayq51afgf"; targetPath = "src/webview/diagram/routing.ts"; targetSymbol = "src/webview/diagram/routing"; }
    }
    allocation a_e_hw5fvgxs5aae_f18f1c0a {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_q2978qmzjwas"; targetPath = "src/webview/diagram/labels.ts"; targetSymbol = "src/webview/diagram/labels"; }
    }
    allocation a_e_hw5fvgxs5aae_ca8e8d08 {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_rnzervqdjytf"; targetPath = "src/webview/diagram/crossings.ts"; targetSymbol = "src/webview/diagram/crossings"; }
    }
    allocation a_e_hw5fvgxs5aae_d3261c78 {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_vyt355ve1bre"; targetPath = "src/webview/diagram/loops.ts"; targetSymbol = "src/webview/diagram/loops"; }
    }
    allocation a_e_hw5fvgxs5aae_a204e898 {
        @Allocation { source = "e_hw5fvgxs5aae"; target = "e_za40pp7zsqee"; targetPath = "src/webview/diagram/route-edit.ts"; targetSymbol = "src/webview/diagram/route-edit"; }
    }
    allocation a_e_hx3eype5179p_42ebe07f {
        @Allocation { source = "e_hx3eype5179p"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_hx58swxa46nf_b31e75e8 {
        @Allocation { source = "e_hx58swxa46nf"; target = "e_03t11vawffjy"; targetPath = "src/webview/diagram/marker.ts"; targetSymbol = "src/webview/diagram/marker"; }
    }
    allocation a_e_hx58swxa46nf_e84a7af8 {
        @Allocation { source = "e_hx58swxa46nf"; target = "e_2t34a2s46f7h"; targetPath = "src/webview/diagram/path-strip.ts"; targetSymbol = "src/webview/diagram/path-strip"; }
    }
    allocation a_e_hx58swxa46nf_898e445c {
        @Allocation { source = "e_hx58swxa46nf"; target = "e_612r84jfev3r"; targetPath = "src/webview/diagram/focus.ts"; targetSymbol = "src/webview/diagram/focus"; }
    }
    allocation a_e_hx58swxa46nf_6a053320 {
        @Allocation { source = "e_hx58swxa46nf"; target = "e_6zwadhaj61de"; targetPath = "src/webview/diagram/tools.ts"; targetSymbol = "src/webview/diagram/tools"; }
    }
    allocation a_e_hx58swxa46nf_330b4aa0 {
        @Allocation { source = "e_hx58swxa46nf"; target = "e_aw41f7566tjt"; targetPath = "src/webview/diagram/zoom-detail.ts"; targetSymbol = "src/webview/diagram/zoom-detail"; }
    }
    allocation a_e_hx58swxa46nf_c179b56a {
        @Allocation { source = "e_hx58swxa46nf"; target = "e_e7a96yb53p4r"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_hx58swxa46nf_7d6acbe6 {
        @Allocation { source = "e_hx58swxa46nf"; target = "e_jhs1tdthk63z"; targetPath = "src/webview/diagram/menu.ts"; targetSymbol = "src/webview/diagram/menu"; }
    }
    allocation a_e_hx58swxa46nf_4364e01c {
        @Allocation { source = "e_hx58swxa46nf"; target = "e_jwcjwhs5t4f9"; targetPath = "src/webview/diagram/inline-input.ts"; targetSymbol = "src/webview/diagram/inline-input"; }
    }
    allocation a_e_hx58swxa46nf_0d5e3f86 {
        @Allocation { source = "e_hx58swxa46nf"; target = "e_z5tv269fszqt"; targetPath = "src/webview/diagram/find.ts"; targetSymbol = "src/webview/diagram/find"; }
    }
    allocation a_e_hz9kvy3wb3gy_3947484b {
        @Allocation { source = "e_hz9kvy3wb3gy"; target = "e_hr9g60ra40p6"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::remove"; }
    }
    allocation a_e_j2wmqxdwz08e_e4133015 {
        @Allocation { source = "e_j2wmqxdwz08e"; target = "e_2k2r4ktem1gm"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::export"; }
    }
    allocation a_e_j3qkgev3z2j4_f870a033 {
        @Allocation { source = "e_j3qkgev3z2j4"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_j5qd5matepsz_8dbbd078 {
        @Allocation { source = "e_j5qd5matepsz"; target = "e_hy42807j3xfe"; targetPath = "src/extension.ts"; targetSymbol = "src/extension#activate"; }
    }
    allocation a_e_j7vsd1kzpaac_475dcb4e {
        @Allocation { source = "e_j7vsd1kzpaac"; target = "e_fws2jpfg8j00"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::serve"; }
    }
    allocation a_e_j9zrmpmbmhd4_f82b2914 {
        @Allocation { source = "e_j9zrmpmbmhd4"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_jatxh354dj8e_42ebe07f {
        @Allocation { source = "e_jatxh354dj8e"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_jc2mmggzkggz_d16177b9 {
        @Allocation { source = "e_jc2mmggzkggz"; target = "e_aj4jfqez32ew"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest"; }
    }
    allocation a_e_jgff7rtmn39k_a44ba368 {
        @Allocation { source = "e_jgff7rtmn39k"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_jgx4gry7d5jf_895ec85e {
        @Allocation { source = "e_jgx4gry7d5jf"; target = "e_6pvh7fawyd86"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools::call"; }
    }
    allocation a_e_jh6q6dt353rg_a3e53e78 {
        @Allocation { source = "e_jh6q6dt353rg"; target = "e_r6trfyepa5kt"; targetPath = "scripts/generate-manifest.ts"; targetSymbol = "scripts/generate-manifest"; }
    }
    allocation a_e_jh6q6dt353rg_552b9ba0 {
        @Allocation { source = "e_jh6q6dt353rg"; target = "e_v9s4m75ccjeb"; targetPath = "scripts/generate-skills.ts"; targetSymbol = "scripts/generate-skills"; }
    }
    allocation a_e_jn82z8sapwxy_f08569f8 {
        @Allocation { source = "e_jn82z8sapwxy"; target = "e_xskgpks23nd2"; targetPath = "src/mcp/discovery.ts"; targetSymbol = "src/mcp/discovery"; }
    }
    allocation a_e_jr1jrfhv76t5_42ebe07f {
        @Allocation { source = "e_jr1jrfhv76t5"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_js7a354mev12_ec153e38 {
        @Allocation { source = "e_js7a354mev12"; target = "e_8att09tra2jd"; targetPath = "src/webview/diagram/align.ts"; targetSymbol = "src/webview/diagram/align"; }
    }
    allocation a_e_js7a354mev12_35f6e214 {
        @Allocation { source = "e_js7a354mev12"; target = "e_8n2mfw909d67"; targetPath = "src/webview/diagram/arrange.ts"; targetSymbol = "src/webview/diagram/arrange"; }
    }
    allocation a_e_js7a354mev12_f252ebfe {
        @Allocation { source = "e_js7a354mev12"; target = "e_ke9vbqjymnn2"; targetPath = "src/webview/diagram/selection-layout.ts"; targetSymbol = "src/webview/diagram/selection-layout"; }
    }
    allocation a_e_jwh3t20xmasf_42d7999a {
        @Allocation { source = "e_jwh3t20xmasf"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_jyxvmg4j0ff8_0d7e71b6 {
        @Allocation { source = "e_jyxvmg4j0ff8"; target = "e_sx9ssryr0921"; targetPath = "crates/sysml-core/src/ids/reconcile.rs"; targetSymbol = "crates::sysml-core::ids::reconcile"; }
    }
    allocation a_e_k0meamdk7d19_f08569f8 {
        @Allocation { source = "e_k0meamdk7d19"; target = "e_xskgpks23nd2"; targetPath = "src/mcp/discovery.ts"; targetSymbol = "src/mcp/discovery"; }
    }
    allocation a_e_k25xxb8ebt5q_4dcdf453 {
        @Allocation { source = "e_k25xxb8ebt5q"; target = "e_7t2tgxyx1jm9"; targetPath = "scripts/install.sh"; targetSymbol = "scripts/install.sh"; }
    }
    allocation a_e_k4f1xhjdp56g_6c6f29e4 {
        @Allocation { source = "e_k4f1xhjdp56g"; target = "e_1b8vaybnwdw2"; targetPath = "crates/sysml-core/src/edit/nest.rs"; targetSymbol = "crates::sysml-core::edit::nest"; }
    }
    allocation a_e_k4f1xhjdp56g_5d62ad8c {
        @Allocation { source = "e_k4f1xhjdp56g"; target = "e_3erdg676v6pz"; targetPath = "crates/sysml-core/src/edit/add_member.rs"; targetSymbol = "crates::sysml-core::edit::add_member"; }
    }
    allocation a_e_k4f1xhjdp56g_afc87fd2 {
        @Allocation { source = "e_k4f1xhjdp56g"; target = "e_atbm3vhz9vkg"; targetPath = "crates/sysml-core/src/edit/delete.rs"; targetSymbol = "crates::sysml-core::edit::delete"; }
    }
    allocation a_e_k4f1xhjdp56g_9373f7e6 {
        @Allocation { source = "e_k4f1xhjdp56g"; target = "e_dsftjnhrykd7"; targetPath = "crates/sysml-core/src/edit/add_element.rs"; targetSymbol = "crates::sysml-core::edit::add_element"; }
    }
    allocation a_e_k4f1xhjdp56g_6f634e26 {
        @Allocation { source = "e_k4f1xhjdp56g"; target = "e_f9wzm8k84chd"; targetPath = "crates/sysml-core/src/edit/insert.rs"; targetSymbol = "crates::sysml-core::edit::insert"; }
    }
    allocation a_e_k4f1xhjdp56g_6a0fb616 {
        @Allocation { source = "e_k4f1xhjdp56g"; target = "e_g176sd4d5ead"; targetPath = "crates/sysml-core/src/edit/move_member.rs"; targetSymbol = "crates::sysml-core::edit::move_member"; }
    }
    allocation a_e_k4f1xhjdp56g_8a638262 {
        @Allocation { source = "e_k4f1xhjdp56g"; target = "e_ngvx4t8v65vj"; targetPath = "crates/sysml-core/src/edit/duplicate.rs"; targetSymbol = "crates::sysml-core::edit::duplicate"; }
    }
    allocation a_e_k5e4k5rkmffq_15951f77 {
        @Allocation { source = "e_k5e4k5rkmffq"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_k78xdv0t8wfq_0f254e90 {
        @Allocation { source = "e_k78xdv0t8wfq"; target = "e_cvyht4gr13rd"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::lock"; }
    }
    allocation a_e_k7h1n2f0hhm8_54710faf {
        @Allocation { source = "e_k7h1n2f0hhm8"; target = "e_c090n7wn4wx4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_k7h1n2f0hhm8_aa2cce7f {
        @Allocation { source = "e_k7h1n2f0hhm8"; target = "e_dep5m69j9e7a"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_k7h1n2f0hhm8_d068c893 {
        @Allocation { source = "e_k7h1n2f0hhm8"; target = "e_hwh7k8pc1dpq"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_kaqxdt61n0bd_e854c1b0 {
        @Allocation { source = "e_kaqxdt61n0bd"; target = "e_d5r1w77yhpcz"; targetPath = "src/webview/markdown/preview.ts"; targetSymbol = "src/webview/markdown/preview"; }
    }
    allocation a_e_kcxqatjwmszs_d7e04c30 {
        @Allocation { source = "e_kcxqatjwmszs"; target = "e_rp1x065tyagm"; targetPath = "src/agent-channels.ts"; targetSymbol = "src/agent-channels"; }
    }
    allocation a_e_kfmdxw1mhae2_42ebe07f {
        @Allocation { source = "e_kfmdxw1mhae2"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_kg2t739wjeqv_366c84a2 {
        @Allocation { source = "e_kg2t739wjeqv"; target = "e_rzzpcqmwtq71"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands#registerRequirementsCommands"; }
    }
    allocation a_e_kg6jp7tsz5gj_820d6e36 {
        @Allocation { source = "e_kg6jp7tsz5gj"; target = "e_77vwhccdyet2"; targetPath = "src/tree/search-view.ts"; targetSymbol = "src/tree/search-view"; }
    }
    allocation a_e_khxrm0s30ymz_231fd564 {
        @Allocation { source = "e_khxrm0s30ymz"; targetGlob = "crates/sysml-core/src/format/*.rs"; }
    }
    allocation a_e_khxrm0s30ymz_1bba8aa1 {
        @Allocation { source = "e_khxrm0s30ymz"; targetGlob = "crates/sysml-ls/src/format.rs"; }
    }
    allocation a_e_khxrm0s30ymz_7f7dd286 {
        @Allocation { source = "e_khxrm0s30ymz"; target = "e_2ayyfvn5b3wq"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_kmjbdwvwdms2_bd100950 {
        @Allocation { source = "e_kmjbdwvwdms2"; target = "e_bcav6ysxs6b5"; targetPath = "src/dodaf/command-flow.ts"; targetSymbol = "src/dodaf/command-flow#runGenerateCommand"; }
    }
    allocation a_e_kn0yt8zz764a_c880cbf9 {
        @Allocation { source = "e_kn0yt8zz764a"; target = "e_d5na9b2kxjk3"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd::status"; }
    }
    allocation a_e_kq9qhxyhhfs9_42ebe07f {
        @Allocation { source = "e_kq9qhxyhhfs9"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_krh0gcgpk37v_90135256 {
        @Allocation { source = "e_krh0gcgpk37v"; target = "e_96zzb5a1ver8"; targetPath = "crates/sysml-cli/src/check_cmd.rs"; targetSymbol = "crates::sysml-cli::check_cmd::run"; }
    }
    allocation a_e_kwd1x4r8m6bc_36f5a8f1 {
        @Allocation { source = "e_kwd1x4r8m6bc"; target = "e_3w5xz2h142m9"; targetPath = "crates/sysml-cli/src/apply_cmd.rs"; targetSymbol = "crates::sysml-cli::apply_cmd"; }
    }
    allocation a_e_kz0m2rsrtb35_f06c2da5 {
        @Allocation { source = "e_kz0m2rsrtb35"; target = "e_5zr722ddjrz8"; targetPath = "src/dodaf/tables/index.ts"; targetSymbol = "src/dodaf/tables"; }
    }
    allocation a_e_kz0m2rsrtb35_a1203e92 {
        @Allocation { source = "e_kz0m2rsrtb35"; target = "e_txn4qrc0qgxf"; targetPath = "src/dodaf/render.ts"; targetSymbol = "src/dodaf/render"; }
    }
    allocation a_e_kzsjd0ccv9dk_dc100bdd {
        @Allocation { source = "e_kzsjd0ccv9dk"; target = "e_jgj4fqcbd561"; targetPath = "crates/sysml-core/src/dependencies.rs"; targetSymbol = "crates::sysml-core::dependencies"; }
    }
    allocation a_e_kzsjd0ccv9dk_9b6e726f {
        @Allocation { source = "e_kzsjd0ccv9dk"; target = "e_n2h4va04vc5f"; targetPath = "crates/sysml-core/src/resolver.rs"; targetSymbol = "crates::sysml-core::resolver"; }
    }
    allocation a_e_m4saj57dx139_edc1b7a9 {
        @Allocation { source = "e_m4saj57dx139"; target = "e_5esgdc1zfx8j"; targetPath = "crates/sysml-ls/src/socket.rs"; targetSymbol = "crates::sysml-ls::socket"; }
    }
    allocation a_e_madr71f9wz5e_f431b52c {
        @Allocation { source = "e_madr71f9wz5e"; target = "e_5t9c4yv5vzen"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_mfshr3ethaq1_c9cbfcb2 {
        @Allocation { source = "e_mfshr3ethaq1"; target = "e_h0f8kz66t2kn"; targetPath = "scripts/check-vsix.ts"; targetSymbol = "scripts/check-vsix"; }
    }
    allocation a_e_mg0ehxysxxtc_cdcec2f8 {
        @Allocation { source = "e_mg0ehxysxxtc"; target = "e_4ycxszg0d19h"; targetPath = "src/mcp/server-controller.ts"; targetSymbol = "src/mcp/server-controller"; }
    }
    allocation a_e_mgev5qg5130y_eacce720 {
        @Allocation { source = "e_mgev5qg5130y"; target = "e_akv2rk055kvz"; targetPath = "src/dodaf/plan.ts"; targetSymbol = "src/dodaf/plan"; }
    }
    allocation a_e_mgev5qg5130y_bb2ec358 {
        @Allocation { source = "e_mgev5qg5130y"; target = "e_ebeagsnjbxvs"; targetPath = "src/dodaf/structure.ts"; targetSymbol = "src/dodaf/structure"; }
    }
    allocation a_e_mgev5qg5130y_b77b67f6 {
        @Allocation { source = "e_mgev5qg5130y"; target = "e_fcrnc65n4p41"; targetPath = "src/dodaf/allocation.ts"; targetSymbol = "src/dodaf/allocation"; }
    }
    allocation a_e_mgev5qg5130y_e1cd1f00 {
        @Allocation { source = "e_mgev5qg5130y"; target = "e_g2qes8bx8vn1"; targetPath = "src/dodaf/checks.ts"; targetSymbol = "src/dodaf/checks"; }
    }
    allocation a_e_mgev5qg5130y_03f98110 {
        @Allocation { source = "e_mgev5qg5130y"; target = "e_h0gwka002faf"; targetPath = "src/dodaf/diagram-builds.ts"; targetSymbol = "src/dodaf/diagram-builds"; }
    }
    allocation a_e_mgev5qg5130y_67c2efa8 {
        @Allocation { source = "e_mgev5qg5130y"; target = "e_vjm29p3bjgwr"; targetPath = "src/dodaf/mapping.ts"; targetSymbol = "src/dodaf/mapping"; }
    }
    allocation a_e_mptxdf7xpcc4_a5e50ce1 {
        @Allocation { source = "e_mptxdf7xpcc4"; target = "e_dk1nafwkbr1k"; targetPath = "crates/sysml-physical/src/tools.rs"; targetSymbol = "crates::sysml-physical::tools::call"; }
    }
    allocation a_e_mr6630kzh2yd_15951f77 {
        @Allocation { source = "e_mr6630kzh2yd"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_mvbtkw168y5z_50a52025 {
        @Allocation { source = "e_mvbtkw168y5z"; target = "e_1xn5ps7pgv0g"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_mvbtkw168y5z_44901415 {
        @Allocation { source = "e_mvbtkw168y5z"; target = "e_gpfvwfakyche"; targetPath = "crates/sysml-physical/src/library.rs"; targetSymbol = "crates::sysml-physical::library"; }
    }
    allocation a_e_mxpcbw3qt375_96051dd0 {
        @Allocation { source = "e_mxpcbw3qt375"; target = "e_3wcqwpp8b512"; targetPath = "src/diagram/resolve.ts"; targetSymbol = "src/diagram/resolve"; }
    }
    allocation a_e_mxpcbw3qt375_b70f476c {
        @Allocation { source = "e_mxpcbw3qt375"; target = "e_65hge4txq0s9"; targetPath = "src/diagram/related.ts"; targetSymbol = "src/diagram/related"; }
    }
    allocation a_e_mxpcbw3qt375_af300fb0 {
        @Allocation { source = "e_mxpcbw3qt375"; target = "e_7r37kk34rfqx"; targetPath = "src/diagram/connections.ts"; targetSymbol = "src/diagram/connections"; }
    }
    allocation a_e_mxpcbw3qt375_271ad02c {
        @Allocation { source = "e_mxpcbw3qt375"; target = "e_83jzem19dn63"; targetPath = "src/diagram/source-mapper.ts"; targetSymbol = "src/diagram/source-mapper"; }
    }
    allocation a_e_mxpcbw3qt375_c3f5bede {
        @Allocation { source = "e_mxpcbw3qt375"; target = "e_f5ghwsj06agh"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model"; }
    }
    allocation a_e_mxpcbw3qt375_96b6e74c {
        @Allocation { source = "e_mxpcbw3qt375"; target = "e_hqd6vwzhkfxj"; targetPath = "src/diagram/relations.ts"; targetSymbol = "src/diagram/relations"; }
    }
    allocation a_e_mxpcbw3qt375_2e9a38cc {
        @Allocation { source = "e_mxpcbw3qt375"; target = "e_p0g0c00d5z6x"; targetPath = "src/diagram/allocation-lines.ts"; targetSymbol = "src/diagram/allocation-lines"; }
    }
    allocation a_e_mxpcbw3qt375_40d64c64 {
        @Allocation { source = "e_mxpcbw3qt375"; target = "e_qr2ye2vbcn42"; targetPath = "src/diagram/reconcile.ts"; targetSymbol = "src/diagram/reconcile"; }
    }
    allocation a_e_mxpcbw3qt375_1fa217b0 {
        @Allocation { source = "e_mxpcbw3qt375"; target = "e_xmt6ayj9teyg"; targetPath = "src/diagram/route-fit.ts"; targetSymbol = "src/diagram/route-fit"; }
    }
    allocation a_e_mz54exhamrap_22ec104d {
        @Allocation { source = "e_mz54exhamrap"; target = "e_tp0gbgc53yyj"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_n2b41f3csttt_eeeeec74 {
        @Allocation { source = "e_n2b41f3csttt"; target = "e_0mb07x2bcp7x"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_n41xrc3yadb2_42ebe07f {
        @Allocation { source = "e_n41xrc3yadb2"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_n4vkyrcsc960_15951f77 {
        @Allocation { source = "e_n4vkyrcsc960"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_n534m10cxdwe_00ae5db8 {
        @Allocation { source = "e_n534m10cxdwe"; target = "e_gysw5ge5sdtv"; targetPath = "src/model-service/undo.ts"; targetSymbol = "src/model-service/undo"; }
    }
    allocation a_e_n534m10cxdwe_a5c732b0 {
        @Allocation { source = "e_n534m10cxdwe"; target = "e_hy6v3j0c0v8x"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_n5dtz9bvfggj_13565400 {
        @Allocation { source = "e_n5dtz9bvfggj"; target = "e_6x2y0b1mdyz3"; targetPath = "src/diagram/write-file.ts"; targetSymbol = "src/diagram/write-file"; }
    }
    allocation a_e_n5dtz9bvfggj_10cf1b14 {
        @Allocation { source = "e_n5dtz9bvfggj"; target = "e_9fxre6szcd31"; targetPath = "src/shared/diagram-format.ts"; targetSymbol = "src/shared/diagram-format"; }
    }
    allocation a_e_nhan251th1ts_895ec85e {
        @Allocation { source = "e_nhan251th1ts"; target = "e_6pvh7fawyd86"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools::call"; }
    }
    allocation a_e_njd6m6rwx07s_5ab046e0 {
        @Allocation { source = "e_njd6m6rwx07s"; target = "e_g1jhc12bx1h1"; targetPath = "crates/sysml-core/src/ids/live.rs"; targetSymbol = "crates::sysml-core::ids::live"; }
    }
    allocation a_e_njevz8rtwgqv_f5717984 {
        @Allocation { source = "e_njevz8rtwgqv"; target = "e_x8z9c9mx17rh"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_nmy74tn4z0s3_da5b9802 {
        @Allocation { source = "e_nmy74tn4z0s3"; target = "e_89crxmc6fmz8"; targetPath = "src/client/workspace-files.ts"; targetSymbol = "src/client/workspace-files"; }
    }
    allocation a_e_nn262sjj53th_927ec3ec {
        @Allocation { source = "e_nn262sjj53th"; target = "e_sthtber2g1mx"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_nnb9vk9cyty0_620cd300 {
        @Allocation { source = "e_nnb9vk9cyty0"; target = "e_0mhfd9jkvn0z"; targetPath = "src/webview/diagram/routing-intents.ts"; targetSymbol = "src/webview/diagram/routing-intents"; }
    }
    allocation a_e_nnb9vk9cyty0_5180f020 {
        @Allocation { source = "e_nnb9vk9cyty0"; target = "e_pd0ayq51afgf"; targetPath = "src/webview/diagram/routing.ts"; targetSymbol = "src/webview/diagram/routing"; }
    }
    allocation a_e_nnb9vk9cyty0_adb3cc83 {
        @Allocation { source = "e_nnb9vk9cyty0"; target = "e_thnfhqdfr61n"; targetPath = "src/webview/diagram/crossings.ts"; targetSymbol = "src/webview/diagram/crossings#findCrossings"; }
    }
    allocation a_e_nnb9vk9cyty0_a204e898 {
        @Allocation { source = "e_nnb9vk9cyty0"; target = "e_za40pp7zsqee"; targetPath = "src/webview/diagram/route-edit.ts"; targetSymbol = "src/webview/diagram/route-edit"; }
    }
    allocation a_e_nqfw54d3fnve_27255b72 {
        @Allocation { source = "e_nqfw54d3fnve"; target = "e_2kvnznjfwsh1"; targetPath = "crates/sysml-core/src/tools/mod.rs"; targetSymbol = "crates::sysml-core::tools"; }
    }
    allocation a_e_nqfw54d3fnve_3c340600 {
        @Allocation { source = "e_nqfw54d3fnve"; target = "e_93r4vgvrjv9m"; targetPath = "crates/sysml-core/src/tools/service.rs"; targetSymbol = "crates::sysml-core::tools::service"; }
    }
    allocation a_e_nqfw54d3fnve_c7d24c6c {
        @Allocation { source = "e_nqfw54d3fnve"; target = "e_zfej6smhys6k"; targetPath = "crates/sysml-core/src/tools/write.rs"; targetSymbol = "crates::sysml-core::tools::write"; }
    }
    allocation a_e_nqfw54d3fnve_2348b12a {
        @Allocation { source = "e_nqfw54d3fnve"; target = "e_zv7zxrzjaqt5"; targetPath = "crates/sysml-core/src/tools/guide_tool.rs"; targetSymbol = "crates::sysml-core::tools::guide_tool"; }
    }
    allocation a_e_nsy54ft3whkd_5594448c {
        @Allocation { source = "e_nsy54ft3whkd"; target = "e_63dgmndwqeqe"; targetPath = "src/mcp/bridge-main.ts"; targetSymbol = "src/mcp/bridge-main"; }
    }
    allocation a_e_nsy54ft3whkd_ea056448 {
        @Allocation { source = "e_nsy54ft3whkd"; target = "e_d0qfg83nz062"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_nvavap7jn3c6_15951f77 {
        @Allocation { source = "e_nvavap7jn3c6"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_nve47ztb6man_79e28010 {
        @Allocation { source = "e_nve47ztb6man"; target = "e_jfqdtb97tzvd"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::run"; }
    }
    allocation a_e_nxze34xhe80y_895ec85e {
        @Allocation { source = "e_nxze34xhe80y"; target = "e_6pvh7fawyd86"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools::call"; }
    }
    allocation a_e_nz24zv4w14v4_96051dd0 {
        @Allocation { source = "e_nz24zv4w14v4"; target = "e_3wcqwpp8b512"; targetPath = "src/diagram/resolve.ts"; targetSymbol = "src/diagram/resolve"; }
    }
    allocation a_e_nz24zv4w14v4_40d64c64 {
        @Allocation { source = "e_nz24zv4w14v4"; target = "e_qr2ye2vbcn42"; targetPath = "src/diagram/reconcile.ts"; targetSymbol = "src/diagram/reconcile"; }
    }
    allocation a_e_p1mtfcq3vax5_0bfaaa41 {
        @Allocation { source = "e_p1mtfcq3vax5"; target = "e_j6kmp68jarak"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_p2v4275x7cnr_602c450a {
        @Allocation { source = "e_p2v4275x7cnr"; target = "e_r34xmrw190ys"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read::call"; }
    }
    allocation a_e_p4ayzq525cza_22ec104d {
        @Allocation { source = "e_p4ayzq525cza"; target = "e_tp0gbgc53yyj"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_p7j0z219700c_cfd8fa92 {
        @Allocation { source = "e_p7j0z219700c"; target = "e_5m8jcjghc1n4"; targetPath = "crates/sysml-physical/src/extract/python.rs"; targetSymbol = "crates::sysml-physical::extract::python"; }
    }
    allocation a_e_p7s3zb9kytdr_231fd564 {
        @Allocation { source = "e_p7s3zb9kytdr"; targetGlob = "crates/sysml-core/src/format/*.rs"; }
    }
    allocation a_e_p9e9eeeejjwy_42ebe07f {
        @Allocation { source = "e_p9e9eeeejjwy"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_pc0jknbcahx0_494f0f78 {
        @Allocation { source = "e_pc0jknbcahx0"; target = "e_13tpq1h8dk4k"; targetPath = "src/diagram/group-commands.ts"; targetSymbol = "src/diagram/group-commands"; }
    }
    allocation a_e_pc0jknbcahx0_354191e4 {
        @Allocation { source = "e_pc0jknbcahx0"; target = "e_4pmhvay1b74n"; targetPath = "src/diagram/groups.ts"; targetSymbol = "src/diagram/groups"; }
    }
    allocation a_e_pc0jknbcahx0_1f07f298 {
        @Allocation { source = "e_pc0jknbcahx0"; target = "e_7a1zzjrecv6e"; targetPath = "src/diagram/visibility-commands.ts"; targetSymbol = "src/diagram/visibility-commands"; }
    }
    allocation a_e_pc0jknbcahx0_d93ed85c {
        @Allocation { source = "e_pc0jknbcahx0"; target = "e_9h1z95shynkh"; targetPath = "src/diagram/style.ts"; targetSymbol = "src/diagram/style"; }
    }
    allocation a_e_pc0jknbcahx0_107296d8 {
        @Allocation { source = "e_pc0jknbcahx0"; target = "e_mejqd0mq2hy4"; targetPath = "src/diagram/visibility.ts"; targetSymbol = "src/diagram/visibility"; }
    }
    allocation a_e_pc0jknbcahx0_01af76a0 {
        @Allocation { source = "e_pc0jknbcahx0"; target = "e_w39e4xf70fp8"; targetPath = "src/diagram/style-commands.ts"; targetSymbol = "src/diagram/style-commands"; }
    }
    allocation a_e_pc2qaame3mc1_642870e0 {
        @Allocation { source = "e_pc2qaame3mc1"; target = "e_v9rp3mdmnadr"; targetPath = "src/agent-ui-driver.ts"; targetSymbol = "src/agent-ui-driver"; }
    }
    allocation a_e_pf6mkznaag2r_64334108 {
        @Allocation { source = "e_pf6mkznaag2r"; target = "e_zm5qq7q6s0g9"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#addToActiveDiagram"; }
    }
    allocation a_e_pfpqgk00b26h_15951f77 {
        @Allocation { source = "e_pfpqgk00b26h"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_pjrqccwypj1y_9e34e246 {
        @Allocation { source = "e_pjrqccwypj1y"; target = "e_ky3v7tdgke7p"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery::write_record"; }
    }
    allocation a_e_pjwxwvkz2a3n_74d64b38 {
        @Allocation { source = "e_pjwxwvkz2a3n"; target = "e_k2repve83w2b"; targetPath = "src/client/plan-requests.ts"; targetSymbol = "src/client/plan-requests"; }
    }
    allocation a_e_pkjkcfh8e95r_9aeebe2c {
        @Allocation { source = "e_pkjkcfh8e95r"; target = "e_2c3h01hmvs4j"; targetPath = "src/dodaf/dodaf-tools.ts"; targetSymbol = "src/dodaf/dodaf-tools"; }
    }
    allocation a_e_pkjkcfh8e95r_78824290 {
        @Allocation { source = "e_pkjkcfh8e95r"; target = "e_71pj9wvce78w"; targetPath = "src/dodaf/generate.ts"; targetSymbol = "src/dodaf/generate"; }
    }
    allocation a_e_pkjkcfh8e95r_940309b0 {
        @Allocation { source = "e_pkjkcfh8e95r"; target = "e_d26bef9c69ax"; targetPath = "src/dodaf/document.ts"; targetSymbol = "src/dodaf/document"; }
    }
    allocation a_e_pkjkcfh8e95r_635d2360 {
        @Allocation { source = "e_pkjkcfh8e95r"; target = "e_zvrer0htecmg"; targetPath = "src/dodaf/workspace-files.ts"; targetSymbol = "src/dodaf/workspace-files"; }
    }
    allocation a_e_pmbehz8ap6af_42ebe07f {
        @Allocation { source = "e_pmbehz8ap6af"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_ps6hm367jp34_15951f77 {
        @Allocation { source = "e_ps6hm367jp34"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_psx37k7rpc1m_0644a260 {
        @Allocation { source = "e_psx37k7rpc1m"; target = "e_1v2ywbapx5t5"; targetPath = "src/requirements/matrix-shape.ts"; targetSymbol = "src/requirements/matrix-shape"; }
    }
    allocation a_e_psx37k7rpc1m_c0f62030 {
        @Allocation { source = "e_psx37k7rpc1m"; target = "e_2dyr1c395dnp"; targetPath = "src/requirements/matrix.ts"; targetSymbol = "src/requirements/matrix"; }
    }
    allocation a_e_psx37k7rpc1m_fbb7fab4 {
        @Allocation { source = "e_psx37k7rpc1m"; target = "e_rev82jpf52az"; targetPath = "src/requirements/matrix-attributes.ts"; targetSymbol = "src/requirements/matrix-attributes"; }
    }
    allocation a_e_ptnchq8fazy4_144b3e48 {
        @Allocation { source = "e_ptnchq8fazy4"; target = "e_wqgq5jk2nch4"; targetPath = "src/agent-integration.ts"; targetSymbol = "src/agent-integration"; }
    }
    allocation a_e_pwbr9y1mgqcc_a44ba368 {
        @Allocation { source = "e_pwbr9y1mgqcc"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_q4j5g9gpjk1q_0527b6e2 {
        @Allocation { source = "e_q4j5g9gpjk1q"; target = "e_x3m1vh7acbg6"; targetPath = "crates/sysml-core/src/tools/guide_tool.rs"; targetSymbol = "crates::sysml-core::tools::guide_tool::call"; }
    }
    allocation a_e_qcpn6ja3smcj_cfd8fa92 {
        @Allocation { source = "e_qcpn6ja3smcj"; target = "e_5m8jcjghc1n4"; targetPath = "crates/sysml-physical/src/extract/python.rs"; targetSymbol = "crates::sysml-physical::extract::python"; }
    }
    allocation a_e_qf6bkktsq3br_e1d38ed8 {
        @Allocation { source = "e_qf6bkktsq3br"; target = "e_j79kpe1dmk5e"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::run"; }
    }
    allocation a_e_qfpnv8199r0z_60dff636 {
        @Allocation { source = "e_qfpnv8199r0z"; target = "e_g3bckt78r0qr"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools"; }
    }
    allocation a_e_qfpnv8199r0z_7aa43682 {
        @Allocation { source = "e_qfpnv8199r0z"; target = "e_q3yd9jfxrk45"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_qfpnv8199r0z_b0b8b5ea {
        @Allocation { source = "e_qfpnv8199r0z"; target = "e_rngemhqkcz60"; targetPath = "crates/sysml-core/src/tools/package_tools.rs"; targetSymbol = "crates::sysml-core::tools::package_tools"; }
    }
    allocation a_e_qkpehyyh92jr_34ba22eb {
        @Allocation { source = "e_qkpehyyh92jr"; target = "e_byf9g62er7p3"; targetPath = "src/dodaf/library.ts"; targetSymbol = "src/dodaf/library#addLibrary"; }
    }
    allocation a_e_qmz05vedsn25_8dfdac08 {
        @Allocation { source = "e_qmz05vedsn25"; target = "e_0czctaepwxpy"; targetPath = "crates/sysml-core/src/tools/dodaf_gen.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_gen"; }
    }
    allocation a_e_qmz05vedsn25_acf2cf3a {
        @Allocation { source = "e_qmz05vedsn25"; target = "e_vdyekf13dzch"; targetPath = "crates/sysml-core/src/tools/dodaf.rs"; targetSymbol = "crates::sysml-core::tools::dodaf"; }
    }
    allocation a_e_qmz05vedsn25_429714ea {
        @Allocation { source = "e_qmz05vedsn25"; target = "e_wx4qcbtsx7e7"; targetPath = "crates/sysml-core/src/tools/dodaf_checks.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_checks"; }
    }
    allocation a_e_qmz05vedsn25_cb82329a {
        @Allocation { source = "e_qmz05vedsn25"; target = "e_wyhmph6sv9m2"; targetPath = "crates/sysml-core/src/tools/dodaf_tables.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_tables"; }
    }
    allocation a_e_qrc7hrd56fdz_f82b2914 {
        @Allocation { source = "e_qrc7hrd56fdz"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_qs4h61vs8k2h_15951f77 {
        @Allocation { source = "e_qs4h61vs8k2h"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_qth8f1f2ygsn_2c238d40 {
        @Allocation { source = "e_qth8f1f2ygsn"; target = "e_b369g8bct5zd"; targetPath = "src/webview/search/main.ts"; targetSymbol = "src/webview/search/main"; }
    }
    allocation a_e_qvhytze1j2vz_062d948b {
        @Allocation { source = "e_qvhytze1j2vz"; target = "e_af4dzhytt3xj"; targetPath = "crates/sysml-core/src/pipeline.rs"; targetSymbol = "crates::sysml-core::pipeline"; }
    }
    allocation a_e_qvhytze1j2vz_449d54ef {
        @Allocation { source = "e_qvhytze1j2vz"; target = "e_bs9951pav0d9"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_qwydm8e7fyn0_42ebe07f {
        @Allocation { source = "e_qwydm8e7fyn0"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_r3jk3sfbdk8q_36cc9660 {
        @Allocation { source = "e_r3jk3sfbdk8q"; target = "e_chbkjbz25bte"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_r3jk3sfbdk8q_e4f73650 {
        @Allocation { source = "e_r3jk3sfbdk8q"; target = "e_kpgafthf2307"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_r3wck2p39q6c_e4f516c0 {
        @Allocation { source = "e_r3wck2p39q6c"; target = "e_3e90e2jwmx7w"; targetPath = "src/mcp/bridge-core.ts"; targetSymbol = "src/mcp/bridge-core"; }
    }
    allocation a_e_r6x71anzb220_42ebe07f {
        @Allocation { source = "e_r6x71anzb220"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_rdfj3f6pxwcv_42ebe07f {
        @Allocation { source = "e_rdfj3f6pxwcv"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_rdqa2p8wt86j_6b490b00 {
        @Allocation { source = "e_rdqa2p8wt86j"; target = "e_z4p90b8zj931"; targetPath = "src/webview/diagram/sequence-layout.ts"; targetSymbol = "src/webview/diagram/sequence-layout"; }
    }
    allocation a_e_re4bk4gm4xqz_07a4c1ef {
        @Allocation { source = "e_re4bk4gm4xqz"; targetGlob = "src/webview/markdown/**"; }
    }
    allocation a_e_re4bk4gm4xqz_c1df8b62 {
        @Allocation { source = "e_re4bk4gm4xqz"; targetGlob = "src/webview/viewer/**"; }
    }
    allocation a_e_rescvzva7pc6_740ef3f8 {
        @Allocation { source = "e_rescvzva7pc6"; target = "e_2ght2frv199p"; targetPath = "scripts/package-targets.ts"; targetSymbol = "scripts/package-targets"; }
    }
    allocation a_e_rfwyhjc64sx3_79e28010 {
        @Allocation { source = "e_rfwyhjc64sx3"; target = "e_jfqdtb97tzvd"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::run"; }
    }
    allocation a_e_rjdmmsk2z56n_8f134284 {
        @Allocation { source = "e_rjdmmsk2z56n"; target = "e_n62d21qqzk3v"; targetPath = "src/client/reverse-requests.ts"; targetSymbol = "src/client/reverse-requests"; }
    }
    allocation a_e_rp7jc5x6nbpq_100c105d {
        @Allocation { source = "e_rp7jc5x6nbpq"; target = "e_2b4ac25dc2rk"; targetPath = "crates/sysml-physical/src/allocate.rs"; targetSymbol = "crates::sysml-physical::allocate"; }
    }
    allocation a_e_rr6ekwvmhdvr_1a9acde8 {
        @Allocation { source = "e_rr6ekwvmhdvr"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_rr6ekwvmhdvr_a1203e92 {
        @Allocation { source = "e_rr6ekwvmhdvr"; target = "e_txn4qrc0qgxf"; targetPath = "src/dodaf/render.ts"; targetSymbol = "src/dodaf/render"; }
    }
    allocation a_e_rtewmxqdwx22_dd032d5a {
        @Allocation { source = "e_rtewmxqdwx22"; target = "e_930vnnxsejqm"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools::call"; }
    }
    allocation a_e_rtg96vvkhgqx_dd032d5a {
        @Allocation { source = "e_rtg96vvkhgqx"; target = "e_930vnnxsejqm"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools::call"; }
    }
    allocation a_e_rye0bjjhxrzr_e4f516c0 {
        @Allocation { source = "e_rye0bjjhxrzr"; target = "e_3e90e2jwmx7w"; targetPath = "src/mcp/bridge-core.ts"; targetSymbol = "src/mcp/bridge-core"; }
    }
    allocation a_e_rzzxjrap43zg_e1d38ed8 {
        @Allocation { source = "e_rzzxjrap43zg"; target = "e_j79kpe1dmk5e"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::run"; }
    }
    allocation a_e_s16g0n1e9cav_abd2c2d4 {
        @Allocation { source = "e_s16g0n1e9cav"; target = "e_g0z9gzy1twwq"; targetPath = "src/markdown/preview.ts"; targetSymbol = "src/markdown/preview"; }
    }
    allocation a_e_s3712ntzr8cs_905833c2 {
        @Allocation { source = "e_s3712ntzr8cs"; target = "e_mqfy6sg359tg"; targetPath = "crates/sysml-core/src/edit/text.rs"; targetSymbol = "crates::sysml-core::edit::text"; }
    }
    allocation a_e_s3712ntzr8cs_b63625e6 {
        @Allocation { source = "e_s3712ntzr8cs"; target = "e_xdynxcpm5f56"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit"; }
    }
    allocation a_e_s9bshsa4fpx4_da5b9802 {
        @Allocation { source = "e_s9bshsa4fpx4"; target = "e_89crxmc6fmz8"; targetPath = "src/client/workspace-files.ts"; targetSymbol = "src/client/workspace-files"; }
    }
    allocation a_e_sc8prbf4xawm_552c871c {
        @Allocation { source = "e_sc8prbf4xawm"; target = "e_rxtmz9s6dvak"; targetPath = "src/webview/properties/main.ts"; targetSymbol = "src/webview/properties/main"; }
    }
    allocation a_e_sc8prbf4xawm_b7bd55b0 {
        @Allocation { source = "e_sc8prbf4xawm"; target = "e_zqhe0mgfs3d6"; targetPath = "src/webview/properties/render.ts"; targetSymbol = "src/webview/properties/render"; }
    }
    allocation a_e_semvnns5kgnf_14b6b1b8 {
        @Allocation { source = "e_semvnns5kgnf"; target = "e_fg9d75gqekxs"; targetPath = "src/requirements/markdown.ts"; targetSymbol = "src/requirements/markdown"; }
    }
    allocation a_e_semvnns5kgnf_e3a94e0c {
        @Allocation { source = "e_semvnns5kgnf"; target = "e_m1c7t0q3fjzq"; targetPath = "src/requirements/document-markdown.ts"; targetSymbol = "src/requirements/document-markdown"; }
    }
    allocation a_e_seq7zdmcvtqw_d8869908 {
        @Allocation { source = "e_seq7zdmcvtqw"; target = "e_x7xt4vt2nmaz"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands"; }
    }
    allocation a_e_sfp9a4c1agv0_42ebe07f {
        @Allocation { source = "e_sfp9a4c1agv0"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_sgt6md9j8g5j_ef4bacef {
        @Allocation { source = "e_sgt6md9j8g5j"; target = "e_rnrhgw7tjvwb"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_shhsystwfpyy_15951f77 {
        @Allocation { source = "e_shhsystwfpyy"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_sp9dgtcag8qd_fe102602 {
        @Allocation { source = "e_sp9dgtcag8qd"; target = "e_7vmhdsermh6x"; targetPath = "crates/sysml-physical/src/extract/rust.rs"; targetSymbol = "crates::sysml-physical::extract::rust"; }
    }
    allocation a_e_sq9dsa5kdeng_50a52025 {
        @Allocation { source = "e_sq9dsa5kdeng"; target = "e_1xn5ps7pgv0g"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_sq9dsa5kdeng_44901415 {
        @Allocation { source = "e_sq9dsa5kdeng"; target = "e_gpfvwfakyche"; targetPath = "crates/sysml-physical/src/library.rs"; targetSymbol = "crates::sysml-physical::library"; }
    }
    allocation a_e_srfzeh6mcvq6_45154928 {
        @Allocation { source = "e_srfzeh6mcvq6"; target = "e_2mhn4m94674h"; targetPath = "src/client/format-host.ts"; targetSymbol = "src/client/format-host"; }
    }
    allocation a_e_srfzeh6mcvq6_7da495e0 {
        @Allocation { source = "e_srfzeh6mcvq6"; target = "e_8sakj0jdh05w"; targetPath = "src/client/format-commands.ts"; targetSymbol = "src/client/format-commands"; }
    }
    allocation a_e_srfzeh6mcvq6_154babf8 {
        @Allocation { source = "e_srfzeh6mcvq6"; target = "e_m7dwcvh29p9g"; targetPath = "src/client/project-commands.ts"; targetSymbol = "src/client/project-commands"; }
    }
    allocation a_e_srfzeh6mcvq6_f60f76b4 {
        @Allocation { source = "e_srfzeh6mcvq6"; target = "e_z49d3d4f3aph"; targetPath = "src/client/project-options.ts"; targetSymbol = "src/client/project-options"; }
    }
    allocation a_e_srm0qj54n5jb_f17a3c0a {
        @Allocation { source = "e_srm0qj54n5jb"; target = "e_5mxtettghqv3"; targetPath = "crates/sysml-core/src/model/mod.rs"; targetSymbol = "crates::sysml-core::model"; }
    }
    allocation a_e_srm0qj54n5jb_c110c20e {
        @Allocation { source = "e_srm0qj54n5jb"; target = "e_gz159g79skn7"; targetPath = "crates/sysml-core/src/model/names.rs"; targetSymbol = "crates::sysml-core::model::names"; }
    }
    allocation a_e_ss1bgxvcnxee_602c450a {
        @Allocation { source = "e_ss1bgxvcnxee"; target = "e_r34xmrw190ys"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read::call"; }
    }
    allocation a_e_st0f5wqkfvwg_42ebe07f {
        @Allocation { source = "e_st0f5wqkfvwg"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_st713cgj9hh7_ac5771e5 {
        @Allocation { source = "e_st713cgj9hh7"; target = "e_bzgcz1cwvfvq"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids"; }
    }
    allocation a_e_styk6bpgangr_108b84fd {
        @Allocation { source = "e_styk6bpgangr"; target = "e_j1hcmq5ay28p"; targetPath = "crates/sysml-ls/src/hub.rs"; targetSymbol = "crates::sysml-ls::hub"; }
    }
    allocation a_e_svj1deafpzvs_7c223e6d {
        @Allocation { source = "e_svj1deafpzvs"; target = "e_fx18cmx6hyjm"; targetPath = "src/tree/library-commands.ts"; targetSymbol = "src/tree/library-commands#registerLibraryCommands"; }
    }
    allocation a_e_t0e6njt048xg_b7b97928 {
        @Allocation { source = "e_t0e6njt048xg"; target = "e_8md3rsjetn44"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd::run"; }
    }
    allocation a_e_t68390qfzasd_91ea50b7 {
        @Allocation { source = "e_t68390qfzasd"; target = "e_3d6kfggqj4tz"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs"; }
    }
    allocation a_e_t68nmzbwbxvj_ab1d17ca {
        @Allocation { source = "e_t68nmzbwbxvj"; target = "e_ecq5nr0r0308"; targetPath = "crates/sysml-core/src/tools/mod.rs"; targetSymbol = "crates::sysml-core::tools::call"; }
    }
    allocation a_e_t7wty6m9aycv_83c058c2 {
        @Allocation { source = "e_t7wty6m9aycv"; target = "e_x2nehzczfbtc"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_ta5339fhgv8z_8dfdac08 {
        @Allocation { source = "e_ta5339fhgv8z"; target = "e_0czctaepwxpy"; targetPath = "crates/sysml-core/src/tools/dodaf_gen.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_gen"; }
    }
    allocation a_e_ta5339fhgv8z_acf2cf3a {
        @Allocation { source = "e_ta5339fhgv8z"; target = "e_vdyekf13dzch"; targetPath = "crates/sysml-core/src/tools/dodaf.rs"; targetSymbol = "crates::sysml-core::tools::dodaf"; }
    }
    allocation a_e_ta5339fhgv8z_429714ea {
        @Allocation { source = "e_ta5339fhgv8z"; target = "e_wx4qcbtsx7e7"; targetPath = "crates/sysml-core/src/tools/dodaf_checks.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_checks"; }
    }
    allocation a_e_ta5339fhgv8z_cb82329a {
        @Allocation { source = "e_ta5339fhgv8z"; target = "e_wyhmph6sv9m2"; targetPath = "crates/sysml-core/src/tools/dodaf_tables.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_tables"; }
    }
    allocation a_e_tc27k8dey0z1_ee432b2a {
        @Allocation { source = "e_tc27k8dey0z1"; target = "e_4r8bjv59rdqb"; targetPath = "src/webview/diagram/export-map.ts"; targetSymbol = "src/webview/diagram/export-map#exportBox"; }
    }
    allocation a_e_tc27k8dey0z1_78de573f {
        @Allocation { source = "e_tc27k8dey0z1"; target = "e_ef7teck9q8my"; targetPath = "src/webview/diagram/export-map.ts"; targetSymbol = "src/webview/diagram/export-map#exportHighlight"; }
    }
    allocation a_e_tec6r4714w58_3da79af2 {
        @Allocation { source = "e_tec6r4714w58"; target = "e_bppvmx3yngc7"; targetPath = "crates/sysml-core/src/edit/comment.rs"; targetSymbol = "crates::sysml-core::edit::comment"; }
    }
    allocation a_e_tec6r4714w58_0962d48c {
        @Allocation { source = "e_tec6r4714w58"; target = "e_t77awgmbh7vq"; targetPath = "crates/sysml-core/src/edit/expression.rs"; targetSymbol = "crates::sysml-core::edit::expression"; }
    }
    allocation a_e_tec6r4714w58_8d8ba016 {
        @Allocation { source = "e_tec6r4714w58"; target = "e_twb4hghmgzvw"; targetPath = "crates/sysml-core/src/edit/tagging.rs"; targetSymbol = "crates::sysml-core::edit::tagging"; }
    }
    allocation a_e_tec6r4714w58_eafc7afe {
        @Allocation { source = "e_tec6r4714w58"; target = "e_zgdthbp95s6m"; targetPath = "crates/sysml-core/src/edit/props.rs"; targetSymbol = "crates::sysml-core::edit::props"; }
    }
    allocation a_e_tfb9zd0e69ng_8108a746 {
        @Allocation { source = "e_tfb9zd0e69ng"; target = "e_rd2k58ar6k6s"; targetPath = "crates/sysml-core/src/tools/schema.rs"; targetSymbol = "crates::sysml-core::tools::schema"; }
    }
    allocation a_e_thhh45p7jw1t_33944e61 {
        @Allocation { source = "e_thhh45p7jw1t"; target = "e_54fevhh84h45"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_tmkg1vppxhrz_e9bd6dc3 {
        @Allocation { source = "e_tmkg1vppxhrz"; target = "e_5r0re854z601"; targetPath = "crates/sysml-core/src/tools/dodaf_gen.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_gen::generate"; }
    }
    allocation a_e_tmqjbe3mjc2s_f431b52c {
        @Allocation { source = "e_tmqjbe3mjc2s"; target = "e_5t9c4yv5vzen"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_trg5bpq47nnk_eb0bd847 {
        @Allocation { source = "e_trg5bpq47nnk"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_trg5bpq47nnk_67b53ad2 {
        @Allocation { source = "e_trg5bpq47nnk"; target = "e_20kvxhjff751"; targetPath = "crates/sysml-core/src/diagram/groups.rs"; targetSymbol = "crates::sysml-core::diagram::groups"; }
    }
    allocation a_e_trg5bpq47nnk_a74eae18 {
        @Allocation { source = "e_trg5bpq47nnk"; target = "e_4cmdg1d2nfgz"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_trg5bpq47nnk_c5e687bb {
        @Allocation { source = "e_trg5bpq47nnk"; target = "e_75q4c8n42t4y"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_trg5bpq47nnk_57019d4c {
        @Allocation { source = "e_trg5bpq47nnk"; target = "e_hp9r4ad2ayhb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_trg5bpq47nnk_0c9b2a42 {
        @Allocation { source = "e_trg5bpq47nnk"; target = "e_msfbn66a4jbw"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_trg5bpq47nnk_c1dcaef9 {
        @Allocation { source = "e_trg5bpq47nnk"; target = "e_nj1t479pj40z"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_tscqy6kjsgms_cdcec2f8 {
        @Allocation { source = "e_tscqy6kjsgms"; target = "e_4ycxszg0d19h"; targetPath = "src/mcp/server-controller.ts"; targetSymbol = "src/mcp/server-controller"; }
    }
    allocation a_e_ttddc653et0n_f9c8f8d0 {
        @Allocation { source = "e_ttddc653et0n"; target = "e_ke5gp2v994xv"; targetPath = "src/client/core-setting.ts"; targetSymbol = "src/client/core-setting"; }
    }
    allocation a_e_ttsx2wcb8anj_15951f77 {
        @Allocation { source = "e_ttsx2wcb8anj"; target = "e_r5c9wvgqp2jc"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands#registerModelCommands"; }
    }
    allocation a_e_ttxjd0yv85q7_dbaa10d5 {
        @Allocation { source = "e_ttxjd0yv85q7"; target = "e_7dkstb4k1j6j"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run"; }
    }
    allocation a_e_ttxjd0yv85q7_1aaf7a52 {
        @Allocation { source = "e_ttxjd0yv85q7"; target = "e_dxztv18ppt72"; targetPath = "crates/sysml-physical/src/lib.rs"; targetSymbol = "crates::sysml-physical"; }
    }
    allocation a_e_tynstjg8rk3n_a133c8b7 {
        @Allocation { source = "e_tynstjg8rk3n"; target = "e_535py3msyq3n"; targetPath = "crates/sysml-physical/src/config.rs"; targetSymbol = "crates::sysml-physical::config"; }
    }
    allocation a_e_v39m9s6e0kpr_f82b2914 {
        @Allocation { source = "e_v39m9s6e0kpr"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_v67rvbb66v3g_42ebe07f {
        @Allocation { source = "e_v67rvbb66v3g"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_v75qns89x5km_602c450a {
        @Allocation { source = "e_v75qns89x5km"; target = "e_r34xmrw190ys"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read::call"; }
    }
    allocation a_e_v7ymzedj4xm4_a24b5b6c {
        @Allocation { source = "e_v7ymzedj4xm4"; target = "e_ykthvm4xqz7z"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model"; }
    }
    allocation a_e_vab2ghe14n2c_1cd92644 {
        @Allocation { source = "e_vab2ghe14n2c"; target = "e_1br9tyfbx2n9"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd::run"; }
    }
    allocation a_e_vc6agtp40rkv_45154928 {
        @Allocation { source = "e_vc6agtp40rkv"; target = "e_2mhn4m94674h"; targetPath = "src/client/format-host.ts"; targetSymbol = "src/client/format-host"; }
    }
    allocation a_e_vc6agtp40rkv_7da495e0 {
        @Allocation { source = "e_vc6agtp40rkv"; target = "e_8sakj0jdh05w"; targetPath = "src/client/format-commands.ts"; targetSymbol = "src/client/format-commands"; }
    }
    allocation a_e_vc6agtp40rkv_154babf8 {
        @Allocation { source = "e_vc6agtp40rkv"; target = "e_m7dwcvh29p9g"; targetPath = "src/client/project-commands.ts"; targetSymbol = "src/client/project-commands"; }
    }
    allocation a_e_vc6agtp40rkv_f60f76b4 {
        @Allocation { source = "e_vc6agtp40rkv"; target = "e_z49d3d4f3aph"; targetPath = "src/client/project-options.ts"; targetSymbol = "src/client/project-options"; }
    }
    allocation a_e_vcw4nfpnxqbe_d1c33fdb {
        @Allocation { source = "e_vcw4nfpnxqbe"; target = "e_wjt49dqcnxhm"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless"; }
    }
    allocation a_e_vd6nywbarsf3_0b210e0e {
        @Allocation { source = "e_vd6nywbarsf3"; target = "e_s3k3wdz6y8e0"; targetPath = "crates/sysml-cli/src/index_cmd.rs"; targetSymbol = "crates::sysml-cli::index_cmd::run"; }
    }
    allocation a_e_vhb03vhvj3se_ddf0ea38 {
        @Allocation { source = "e_vhb03vhvj3se"; target = "e_ptwxww0h7frm"; targetPath = "crates/sysml-core/src/edit/find_replace.rs"; targetSymbol = "crates::sysml-core::edit::find_replace"; }
    }
    allocation a_e_vjkdn7rbe044_d7193c6e {
        @Allocation { source = "e_vjkdn7rbe044"; target = "e_7a33spmp9pdt"; targetPath = "crates/sysml-core/src/edit/variability.rs"; targetSymbol = "crates::sysml-core::edit::variability"; }
    }
    allocation a_e_vjwe46fp7d8y_740ef3f8 {
        @Allocation { source = "e_vjwe46fp7d8y"; target = "e_2ght2frv199p"; targetPath = "scripts/package-targets.ts"; targetSymbol = "scripts/package-targets"; }
    }
    allocation a_e_vm93ps35hc57_602c450a {
        @Allocation { source = "e_vm93ps35hc57"; target = "e_r34xmrw190ys"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read::call"; }
    }
    allocation a_e_vnvcfarqfvw8_c2d5c868 {
        @Allocation { source = "e_vnvcfarqfvw8"; target = "e_4sn8tbwtt73t"; targetPath = "src/webview/requirements/configurations-view.ts"; targetSymbol = "src/webview/requirements/configurations-view"; }
    }
    allocation a_e_vp9n3phhnfzf_f82b2914 {
        @Allocation { source = "e_vp9n3phhnfzf"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_vpgvtkwpj1qf_ba2c1039 {
        @Allocation { source = "e_vpgvtkwpj1qf"; target = "e_s7rbcy31gts1"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock"; }
    }
    allocation a_e_vr89b69vvzbd_366c84a2 {
        @Allocation { source = "e_vr89b69vvzbd"; target = "e_rzzpcqmwtq71"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands#registerRequirementsCommands"; }
    }
    allocation a_e_vs1dqkthqqvk_9f0fc70b {
        @Allocation { source = "e_vs1dqkthqqvk"; targetGlob = "crates/sysml-cli/src/fmt_cmd.rs"; }
    }
    allocation a_e_vs1dqkthqqvk_c49636c9 {
        @Allocation { source = "e_vs1dqkthqqvk"; target = "e_5b8qw3g62jfs"; targetPath = "crates/sysml-cli/src/check_cmd.rs"; targetSymbol = "crates::sysml-cli::check_cmd"; }
    }
    allocation a_e_vs1dqkthqqvk_1976ad81 {
        @Allocation { source = "e_vs1dqkthqqvk"; target = "e_awmjb4a24pjs"; targetPath = "crates/sysml-cli/src/query_cmd.rs"; targetSymbol = "crates::sysml-cli::query_cmd"; }
    }
    allocation a_e_vs1dqkthqqvk_424921a1 {
        @Allocation { source = "e_vs1dqkthqqvk"; target = "e_t71p3rpa2dpz"; targetPath = "crates/sysml-cli/src/index_cmd.rs"; targetSymbol = "crates::sysml-cli::index_cmd"; }
    }
    allocation a_e_vwpc758wrhfg_83c058c2 {
        @Allocation { source = "e_vwpc758wrhfg"; target = "e_x2nehzczfbtc"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_vya4rmcwwfs3_5bc46b00 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_8x6wceq43zjf"; targetPath = "src/diagram/outline.ts"; targetSymbol = "src/diagram/outline"; }
    }
    allocation a_e_vya4rmcwwfs3_662681c0 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_9pqf8grfs8gk"; targetPath = "src/tree/outline-view.ts"; targetSymbol = "src/tree/outline-view"; }
    }
    allocation a_e_vya4rmcwwfs3_28113b8e {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_9zqp5516r3wp"; targetPath = "src/webview/diagram/guides.ts"; targetSymbol = "src/webview/diagram/guides"; }
    }
    allocation a_e_vya4rmcwwfs3_b4f52acc {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_c4z0x6tte5a6"; targetPath = "src/webview/diagram/names.ts"; targetSymbol = "src/webview/diagram/names"; }
    }
    allocation a_e_vya4rmcwwfs3_f9045db8 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_f4q7jmt13xcv"; targetPath = "src/webview/diagram/connect.ts"; targetSymbol = "src/webview/diagram/connect"; }
    }
    allocation a_e_vya4rmcwwfs3_c9a63be8 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_h19vyapfha1y"; targetPath = "src/webview/diagram/snap.ts"; targetSymbol = "src/webview/diagram/snap"; }
    }
    allocation a_e_vya4rmcwwfs3_66dc5854 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_jjferh9rqqff"; targetPath = "src/webview/diagram/shortcuts.ts"; targetSymbol = "src/webview/diagram/shortcuts"; }
    }
    allocation a_e_vya4rmcwwfs3_c74a7a10 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_kt92wf0zytep"; targetPath = "src/webview/diagram/key-modes.ts"; targetSymbol = "src/webview/diagram/key-modes"; }
    }
    allocation a_e_vya4rmcwwfs3_65dd3428 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_m4228278zbjn"; targetPath = "src/webview/diagram/scene.ts"; targetSymbol = "src/webview/diagram/scene"; }
    }
    allocation a_e_vya4rmcwwfs3_6f1c0240 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_pypfcrgvr7wj"; targetPath = "src/webview/diagram/lasso.ts"; targetSymbol = "src/webview/diagram/lasso"; }
    }
    allocation a_e_vya4rmcwwfs3_5086df6c {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_qrvpmpae0w1w"; targetPath = "src/webview/diagram/view-input.ts"; targetSymbol = "src/webview/diagram/view-input"; }
    }
    allocation a_e_vya4rmcwwfs3_ca953920 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_rs75gr03r37y"; targetPath = "src/diagram/spoken.ts"; targetSymbol = "src/diagram/spoken"; }
    }
    allocation a_e_vya4rmcwwfs3_ea14826a {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_t20bmch6bgmc"; targetPath = "src/webview/diagram/reveal.ts"; targetSymbol = "src/webview/diagram/reveal"; }
    }
    allocation a_e_vya4rmcwwfs3_041b974e {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_wppfe842h6gx"; targetPath = "src/webview/diagram/keymap.ts"; targetSymbol = "src/webview/diagram/keymap"; }
    }
    allocation a_e_vya4rmcwwfs3_96f91850 {
        @Allocation { source = "e_vya4rmcwwfs3"; target = "e_zajzrf62d8zj"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction"; }
    }
    allocation a_e_vzbmv4558vbb_77ff9f12 {
        @Allocation { source = "e_vzbmv4558vbb"; target = "e_2pbsj0yn9adw"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::add"; }
    }
    allocation a_e_w7f89wmbgyx7_b4297a21 {
        @Allocation { source = "e_w7f89wmbgyx7"; target = "e_3ajsfn6nzgtm"; targetPath = "crates/sysml-core/src/inlay.rs"; targetSymbol = "crates::sysml-core::inlay::inlay_hints"; }
    }
    allocation a_e_w7f89wmbgyx7_8b3e79b1 {
        @Allocation { source = "e_w7f89wmbgyx7"; target = "e_bj59xmpq2t9j"; targetPath = "crates/sysml-core/src/inlay.rs"; targetSymbol = "crates::sysml-core::inlay"; }
    }
    allocation a_e_w7f89wmbgyx7_eda3a761 {
        @Allocation { source = "e_w7f89wmbgyx7"; target = "e_k5ntvtwjjmsy"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist"; }
    }
    allocation a_e_wb0gd959c4sr_366878d2 {
        @Allocation { source = "e_wb0gd959c4sr"; target = "e_16k2j0mmc4e1"; targetPath = "src/dodaf/command-flow.ts"; targetSymbol = "src/dodaf/command-flow"; }
    }
    allocation a_e_wb0gd959c4sr_96de415a {
        @Allocation { source = "e_wb0gd959c4sr"; target = "e_4q0ptnygmd28"; targetPath = "src/dodaf/commands.ts"; targetSymbol = "src/dodaf/commands"; }
    }
    allocation a_e_wb5qby354d3y_42ebe07f {
        @Allocation { source = "e_wb5qby354d3y"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_wezt63kdagjw_42ebe07f {
        @Allocation { source = "e_wezt63kdagjw"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_wg39x7cexmw2_0794c5f8 {
        @Allocation { source = "e_wg39x7cexmw2"; target = "e_4hh96ayycjq8"; targetPath = "src/client/model-requests.ts"; targetSymbol = "src/client/model-requests"; }
    }
    allocation a_e_wg39x7cexmw2_79463520 {
        @Allocation { source = "e_wg39x7cexmw2"; target = "e_7jnffqay5wa3"; targetPath = "src/client/model-tree.ts"; targetSymbol = "src/client/model-tree"; }
    }
    allocation a_e_wg39x7cexmw2_ed1dd434 {
        @Allocation { source = "e_wg39x7cexmw2"; target = "e_gth4rraqk639"; targetPath = "src/client/server-index.ts"; targetSymbol = "src/client/server-index"; }
    }
    allocation a_e_whdtqnasy4gv_366c84a2 {
        @Allocation { source = "e_whdtqnasy4gv"; target = "e_rzzpcqmwtq71"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands#registerRequirementsCommands"; }
    }
    allocation a_e_wp73xjrj53c5_e7d95ca0 {
        @Allocation { source = "e_wp73xjrj53c5"; target = "e_075734nxt3e2"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements"; }
    }
    allocation a_e_wp73xjrj53c5_9efc1766 {
        @Allocation { source = "e_wp73xjrj53c5"; target = "e_wxvtrca9tmp4"; targetPath = "crates/sysml-core/src/edit/requirement_parts.rs"; targetSymbol = "crates::sysml-core::edit::requirement_parts"; }
    }
    allocation a_e_wr4epz3bgx8h_1957be28 {
        @Allocation { source = "e_wr4epz3bgx8h"; target = "e_gtbe0h2xd1yz"; targetPath = "crates/sysml-core/src/tools/write.rs"; targetSymbol = "crates::sysml-core::tools::write::call"; }
    }
    allocation a_e_wvaskvcnkh5b_6a856469 {
        @Allocation { source = "e_wvaskvcnkh5b"; target = "e_z74p362w94z9"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_wvmaq3vcy39v_9be4f010 {
        @Allocation { source = "e_wvmaq3vcy39v"; target = "e_mg35sj1144kb"; targetPath = "src/dodaf/library.ts"; targetSymbol = "src/dodaf/library"; }
    }
    allocation a_e_ww8tyzbfnxkt_d0938b61 {
        @Allocation { source = "e_ww8tyzbfnxkt"; target = "e_4pxef118yr4s"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_wz5mjwrwmcf6_00ae5db8 {
        @Allocation { source = "e_wz5mjwrwmcf6"; target = "e_gysw5ge5sdtv"; targetPath = "src/model-service/undo.ts"; targetSymbol = "src/model-service/undo"; }
    }
    allocation a_e_wz5mjwrwmcf6_a5c732b0 {
        @Allocation { source = "e_wz5mjwrwmcf6"; target = "e_hy6v3j0c0v8x"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_x5bj47en2jqq_a44ba368 {
        @Allocation { source = "e_x5bj47en2jqq"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_x5s3p472hr7p_dd032d5a {
        @Allocation { source = "e_x5s3p472hr7p"; target = "e_930vnnxsejqm"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools::call"; }
    }
    allocation a_e_x5tnqdphy9k6_36f688bd {
        @Allocation { source = "e_x5tnqdphy9k6"; target = "e_rqphv2j1hc7w"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_x6ktfpb08jrz_f82b2914 {
        @Allocation { source = "e_x6ktfpb08jrz"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_x7y42csphfbs_83c058c2 {
        @Allocation { source = "e_x7y42csphfbs"; target = "e_x2nehzczfbtc"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_x80dp8r03mcd_3b77e104 {
        @Allocation { source = "e_x80dp8r03mcd"; target = "e_200v3kqm102j"; targetPath = "src/requirements/relations.ts"; targetSymbol = "src/requirements/relations"; }
    }
    allocation a_e_x80dp8r03mcd_f404487e {
        @Allocation { source = "e_x80dp8r03mcd"; target = "e_4syjd4t64ca9"; targetPath = "src/requirements/queries.ts"; targetSymbol = "src/requirements/queries"; }
    }
    allocation a_e_x80dp8r03mcd_df24f020 {
        @Allocation { source = "e_x80dp8r03mcd"; target = "e_avakm7vzajaj"; targetPath = "src/requirements/document-model.ts"; targetSymbol = "src/requirements/document-model"; }
    }
    allocation a_e_x80dp8r03mcd_14b6b1b8 {
        @Allocation { source = "e_x80dp8r03mcd"; target = "e_fg9d75gqekxs"; targetPath = "src/requirements/markdown.ts"; targetSymbol = "src/requirements/markdown"; }
    }
    allocation a_e_x80dp8r03mcd_e3a94e0c {
        @Allocation { source = "e_x80dp8r03mcd"; target = "e_m1c7t0q3fjzq"; targetPath = "src/requirements/document-markdown.ts"; targetSymbol = "src/requirements/document-markdown"; }
    }
    allocation a_e_x80dp8r03mcd_814b8b98 {
        @Allocation { source = "e_x80dp8r03mcd"; target = "e_qhe6ejmht9vk"; targetPath = "src/requirements/gaps.ts"; targetSymbol = "src/requirements/gaps"; }
    }
    allocation a_e_x8p65y0x6bme_ebe7c0e9 {
        @Allocation { source = "e_x8p65y0x6bme"; target = "e_r14dtsztzsa0"; targetPath = "crates/sysml-core/src/cache.rs"; targetSymbol = "crates::sysml-core::cache"; }
    }
    allocation a_e_x92h2631dg83_8108a746 {
        @Allocation { source = "e_x92h2631dg83"; target = "e_rd2k58ar6k6s"; targetPath = "crates/sysml-core/src/tools/schema.rs"; targetSymbol = "crates::sysml-core::tools::schema"; }
    }
    allocation a_e_xc2bey01qw29_27f5d402 {
        @Allocation { source = "e_xc2bey01qw29"; target = "e_dt14jt4a8aqm"; targetPath = "src/command-events.ts"; targetSymbol = "src/command-events"; }
    }
    allocation a_e_xc36ga8vj84j_bf2590cc {
        @Allocation { source = "e_xc36ga8vj84j"; target = "e_xxg7hvqsm6qr"; targetPath = "src/webview/requirements/matrix-view.ts"; targetSymbol = "src/webview/requirements/matrix-view"; }
    }
    allocation a_e_xcjtma5656pv_820d6e36 {
        @Allocation { source = "e_xcjtma5656pv"; target = "e_77vwhccdyet2"; targetPath = "src/tree/search-view.ts"; targetSymbol = "src/tree/search-view"; }
    }
    allocation a_e_xfseqeqmvszh_9b237314 {
        @Allocation { source = "e_xfseqeqmvszh"; target = "e_33bvpr5sspcs"; targetPath = "crates/sysml-core/src/edit/use_case.rs"; targetSymbol = "crates::sysml-core::edit::use_case"; }
    }
    allocation a_e_xfseqeqmvszh_6da498b8 {
        @Allocation { source = "e_xfseqeqmvszh"; target = "e_4tqkgzhwz0mb"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior"; }
    }
    allocation a_e_xfseqeqmvszh_130eb170 {
        @Allocation { source = "e_xfseqeqmvszh"; target = "e_dsbsykxkrh9p"; targetPath = "crates/sysml-core/src/edit/behavior_model.rs"; targetSymbol = "crates::sysml-core::edit::behavior_model"; }
    }
    allocation a_e_xgxtxvhe8h9v_42d7999a {
        @Allocation { source = "e_xgxtxvhe8h9v"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_xhk6p350ejfq_6b0186fc {
        @Allocation { source = "e_xhk6p350ejfq"; target = "e_gfp5maekvtxd"; targetPath = "src/requirements/configurations.ts"; targetSymbol = "src/requirements/configurations"; }
    }
    allocation a_e_xhk6p350ejfq_17b87ff0 {
        @Allocation { source = "e_xhk6p350ejfq"; target = "e_q5s9x8evq1zs"; targetPath = "src/requirements/configurations-shape.ts"; targetSymbol = "src/requirements/configurations-shape"; }
    }
    allocation a_e_xhstqz8k8v1f_0c2b1f8e {
        @Allocation { source = "e_xhstqz8k8v1f"; target = "e_736f1cfrby4e"; targetPath = "crates/sysml-core/src/edit/delete_impact.rs"; targetSymbol = "crates::sysml-core::edit::delete_impact"; }
    }
    allocation a_e_xjtn134a3jsr_a5b6c40a {
        @Allocation { source = "e_xjtn134a3jsr"; target = "e_frh2en723eyx"; targetPath = "crates/sysml-physical/src/extract/typescript.rs"; targetSymbol = "crates::sysml-physical::extract::typescript"; }
    }
    allocation a_e_xmfkh7s5qxaa_895ec85e {
        @Allocation { source = "e_xmfkh7s5qxaa"; target = "e_6pvh7fawyd86"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools::call"; }
    }
    allocation a_e_xqjfqmgk5raz_ed3defb4 {
        @Allocation { source = "e_xqjfqmgk5raz"; target = "e_4p5xc65db7e1"; targetPath = "src/diagram/diagram-index.ts"; targetSymbol = "src/diagram/diagram-index"; }
    }
    allocation a_e_xqjfqmgk5raz_d69f578e {
        @Allocation { source = "e_xqjfqmgk5raz"; target = "e_ehc2tsh9w5t5"; targetPath = "src/diagram/shown-in.ts"; targetSymbol = "src/diagram/shown-in"; }
    }
    allocation a_e_xr8vn8qnnep4_28113b8e {
        @Allocation { source = "e_xr8vn8qnnep4"; target = "e_9zqp5516r3wp"; targetPath = "src/webview/diagram/guides.ts"; targetSymbol = "src/webview/diagram/guides"; }
    }
    allocation a_e_xr8vn8qnnep4_f9045db8 {
        @Allocation { source = "e_xr8vn8qnnep4"; target = "e_f4q7jmt13xcv"; targetPath = "src/webview/diagram/connect.ts"; targetSymbol = "src/webview/diagram/connect"; }
    }
    allocation a_e_xr8vn8qnnep4_c9a63be8 {
        @Allocation { source = "e_xr8vn8qnnep4"; target = "e_h19vyapfha1y"; targetPath = "src/webview/diagram/snap.ts"; targetSymbol = "src/webview/diagram/snap"; }
    }
    allocation a_e_xr8vn8qnnep4_65dd3428 {
        @Allocation { source = "e_xr8vn8qnnep4"; target = "e_m4228278zbjn"; targetPath = "src/webview/diagram/scene.ts"; targetSymbol = "src/webview/diagram/scene"; }
    }
    allocation a_e_xr8vn8qnnep4_6f1c0240 {
        @Allocation { source = "e_xr8vn8qnnep4"; target = "e_pypfcrgvr7wj"; targetPath = "src/webview/diagram/lasso.ts"; targetSymbol = "src/webview/diagram/lasso"; }
    }
    allocation a_e_xr8vn8qnnep4_5086df6c {
        @Allocation { source = "e_xr8vn8qnnep4"; target = "e_qrvpmpae0w1w"; targetPath = "src/webview/diagram/view-input.ts"; targetSymbol = "src/webview/diagram/view-input"; }
    }
    allocation a_e_xr8vn8qnnep4_96f91850 {
        @Allocation { source = "e_xr8vn8qnnep4"; target = "e_zajzrf62d8zj"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction"; }
    }
    allocation a_e_xth43kx45zj0_42ebe07f {
        @Allocation { source = "e_xth43kx45zj0"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_xvs096ekpdz8_79e28010 {
        @Allocation { source = "e_xvs096ekpdz8"; target = "e_jfqdtb97tzvd"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::run"; }
    }
    allocation a_e_xx7pyysx3ajq_0f62d427 {
        @Allocation { source = "e_xx7pyysx3ajq"; target = "e_qf38pc3vbdsb"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery"; }
    }
    allocation a_e_xx8e1yhp8was_144b3e48 {
        @Allocation { source = "e_xx8e1yhp8was"; target = "e_wqgq5jk2nch4"; targetPath = "src/agent-integration.ts"; targetSymbol = "src/agent-integration"; }
    }
    allocation a_e_y2g7kavznd95_4812633d {
        @Allocation { source = "e_y2g7kavznd95"; target = "e_9j9thrgd422j"; targetPath = "crates/sysml-ls/src/winpipe.rs"; targetSymbol = "crates::sysml-ls::winpipe"; }
    }
    allocation a_e_y3c79qyztqas_0f254e90 {
        @Allocation { source = "e_y3c79qyztqas"; target = "e_cvyht4gr13rd"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::lock"; }
    }
    allocation a_e_y3nwfzsf6hvj_2f4fd6b2 {
        @Allocation { source = "e_y3nwfzsf6hvj"; target = "e_ssy7jpvww6nr"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools::call"; }
    }
    allocation a_e_ye944dbnbh33_f93634ff {
        @Allocation { source = "e_ye944dbnbh33"; target = "e_5cs19rcfc0hk"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check::check"; }
    }
    allocation a_e_yepbzvbxbdvf_33944e61 {
        @Allocation { source = "e_yepbzvbxbdvf"; target = "e_54fevhh84h45"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_yepbzvbxbdvf_2200f141 {
        @Allocation { source = "e_yepbzvbxbdvf"; target = "e_901dxpxpf9pa"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_yhfmjw2ej1wq_e9dd15f7 {
        @Allocation { source = "e_yhfmjw2ej1wq"; target = "e_mbsag4xswhwg"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_yj6cyezebcx1_f82b2914 {
        @Allocation { source = "e_yj6cyezebcx1"; target = "e_xcjg2qzd8cxk"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::call"; }
    }
    allocation a_e_ymstqjj424d2_79e28010 {
        @Allocation { source = "e_ymstqjj424d2"; target = "e_jfqdtb97tzvd"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::run"; }
    }
    allocation a_e_ynx86c11v90h_9b237314 {
        @Allocation { source = "e_ynx86c11v90h"; target = "e_33bvpr5sspcs"; targetPath = "crates/sysml-core/src/edit/use_case.rs"; targetSymbol = "crates::sysml-core::edit::use_case"; }
    }
    allocation a_e_ynx86c11v90h_6da498b8 {
        @Allocation { source = "e_ynx86c11v90h"; target = "e_4tqkgzhwz0mb"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior"; }
    }
    allocation a_e_ynx86c11v90h_130eb170 {
        @Allocation { source = "e_ynx86c11v90h"; target = "e_dsbsykxkrh9p"; targetPath = "crates/sysml-core/src/edit/behavior_model.rs"; targetSymbol = "crates::sysml-core::edit::behavior_model"; }
    }
    allocation a_e_ypfftf2n33xs_1b9e1adf {
        @Allocation { source = "e_ypfftf2n33xs"; target = "e_gvc5n5xjvb20"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope"; }
    }
    allocation a_e_ypq591jfxhbm_2f4fd6b2 {
        @Allocation { source = "e_ypq591jfxhbm"; target = "e_ssy7jpvww6nr"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools::call"; }
    }
    allocation a_e_yqkkcstc4xhd_ca641c40 {
        @Allocation { source = "e_yqkkcstc4xhd"; target = "e_rrd6g35wjhe5"; targetPath = "src/tree/properties-view.ts"; targetSymbol = "src/tree/properties-view"; }
    }
    allocation a_e_ysghb6wps9tt_7b3dd0ce {
        @Allocation { source = "e_ysghb6wps9tt"; target = "e_225wsg1nvfsv"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_ysghb6wps9tt_53b1d7a8 {
        @Allocation { source = "e_ysghb6wps9tt"; target = "e_51mv4v47gmxs"; targetPath = "src/tree/hold-selection.ts"; targetSymbol = "src/tree/hold-selection"; }
    }
    allocation a_e_ysghb6wps9tt_4dba2680 {
        @Allocation { source = "e_ysghb6wps9tt"; target = "e_q3tx61ta5jxz"; targetPath = "src/tree/drop.ts"; targetSymbol = "src/tree/drop"; }
    }
    allocation a_e_ysghb6wps9tt_f2bb351c {
        @Allocation { source = "e_ysghb6wps9tt"; target = "e_wepqefaxzwrr"; targetPath = "src/tree/rescan-scheduler.ts"; targetSymbol = "src/tree/rescan-scheduler"; }
    }
    allocation a_e_ysmqk65q1dzn_23108e47 {
        @Allocation { source = "e_ysmqk65q1dzn"; target = "e_kv1ky9acpzan"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_ytddw01eeqa7_42ebe07f {
        @Allocation { source = "e_ytddw01eeqa7"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_ytn3yrrm88gs_a44ba368 {
        @Allocation { source = "e_ytn3yrrm88gs"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_yv3b5bxa4d98_edc1b7a9 {
        @Allocation { source = "e_yv3b5bxa4d98"; target = "e_5esgdc1zfx8j"; targetPath = "crates/sysml-ls/src/socket.rs"; targetSymbol = "crates::sysml-ls::socket"; }
    }
    allocation a_e_yv3yf1qew7dw_dd032d5a {
        @Allocation { source = "e_yv3yf1qew7dw"; target = "e_930vnnxsejqm"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools::call"; }
    }
    allocation a_e_yw6dphpj6haq_1395fe3c {
        @Allocation { source = "e_yw6dphpj6haq"; target = "e_2ddsc0wrxsjv"; targetPath = "crates/sysml-core/src/ids/sidecar.rs"; targetSymbol = "crates::sysml-core::ids::sidecar"; }
    }
    allocation a_e_ywprcbftmva2_d1c33fdb {
        @Allocation { source = "e_ywprcbftmva2"; target = "e_wjt49dqcnxhm"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless"; }
    }
    allocation a_e_yyke4dzg5kq4_5fd2cfe9 {
        @Allocation { source = "e_yyke4dzg5kq4"; target = "e_5pb5569tjcn4"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::check"; }
    }
    allocation a_e_yzme3p6xddxh_d08f2c2b {
        @Allocation { source = "e_yzme3p6xddxh"; target = "e_z1980rqzagm5"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate::validate_document"; }
    }
    allocation a_e_z1ndqrvkenj1_3abd84b2 {
        @Allocation { source = "e_z1ndqrvkenj1"; target = "e_styg52whhzzh"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_z2pwz1n3we24_e1d38ed8 {
        @Allocation { source = "e_z2pwz1n3we24"; target = "e_j79kpe1dmk5e"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::run"; }
    }
    allocation a_e_z6he0zf8p9rd_bd2217df {
        @Allocation { source = "e_z6he0zf8p9rd"; target = "e_8vgmcvnd51av"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_z6he0zf8p9rd_83c058c2 {
        @Allocation { source = "e_z6he0zf8p9rd"; target = "e_x2nehzczfbtc"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_z70krkc9w3xv_16877f8d {
        @Allocation { source = "e_z70krkc9w3xv"; target = "e_tythqv6203dt"; targetPath = "crates/sysml-physical/src/tools.rs"; targetSymbol = "crates::sysml-physical::tools"; }
    }
    allocation a_e_z9b5ggynvg06_ac23e648 {
        @Allocation { source = "e_z9b5ggynvg06"; target = "e_j7knzzdt0dcm"; targetPath = "src/markdown/plugin.ts"; targetSymbol = "src/markdown/plugin"; }
    }
    allocation a_e_za9vpj4azsnz_42ebe07f {
        @Allocation { source = "e_za9vpj4azsnz"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_zddzebrb6fgw_42ebe07f {
        @Allocation { source = "e_zddzebrb6fgw"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_zdqn3vp39x0k_e9ede5a5 {
        @Allocation { source = "e_zdqn3vp39x0k"; target = "e_ebrnf1gc20y5"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider#goToDefinition"; }
    }
    allocation a_e_zg2ped14m4ex_7ff7a1cc {
        @Allocation { source = "e_zg2ped14m4ex"; target = "e_04h8582ntrk5"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#showInDiagram"; }
    }
    allocation a_e_zk8gcd0kadz0_6a71686a {
        @Allocation { source = "e_zk8gcd0kadz0"; target = "e_32g395pwkzdk"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_zk8gcd0kadz0_07d20aa0 {
        @Allocation { source = "e_zk8gcd0kadz0"; target = "e_47a4j3pd4mk2"; targetPath = "src/diagnostics/lint-plan.ts"; targetSymbol = "src/diagnostics/lint-plan"; }
    }
    allocation a_e_zk8gcd0kadz0_698a79dc {
        @Allocation { source = "e_zk8gcd0kadz0"; target = "e_vvhmrdgxp3r6"; targetPath = "src/diagnostics/diagram-publisher.ts"; targetSymbol = "src/diagnostics/diagram-publisher"; }
    }
    allocation a_e_zpvnvf78by75_42ebe07f {
        @Allocation { source = "e_zpvnvf78by75"; target = "e_jzr7f30k55zr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
    }
    allocation a_e_zxyt0q65pezc_0bfaaa41 {
        @Allocation { source = "e_zxyt0q65pezc"; target = "e_j6kmp68jarak"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_zyqbwby68myt_dc100bdd {
        @Allocation { source = "e_zyqbwby68myt"; target = "e_jgj4fqcbd561"; targetPath = "crates/sysml-core/src/dependencies.rs"; targetSymbol = "crates::sysml-core::dependencies"; }
    }
    allocation a_e_zyqbwby68myt_9b6e726f {
        @Allocation { source = "e_zyqbwby68myt"; target = "e_n2h4va04vc5f"; targetPath = "crates/sysml-core/src/resolver.rs"; targetSymbol = "crates::sysml-core::resolver"; }
    }
    allocation a_e_zzpf3rnaeg2t_1b7790db {
        @Allocation { source = "e_zzpf3rnaeg2t"; target = "e_3016gs9f4p3s"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_zzpf3rnaeg2t_148da5a8 {
        @Allocation { source = "e_zzpf3rnaeg2t"; target = "e_jnsr6f27thqq"; targetPath = "src/client/supervisor.ts"; targetSymbol = "src/client/supervisor"; }
    }
    allocation a_e_zzpf3rnaeg2t_8cc5a3f8 {
        @Allocation { source = "e_zzpf3rnaeg2t"; target = "e_w83xpxepe54m"; targetPath = "src/client/restart-policy.ts"; targetSymbol = "src/client/restart-policy"; }
    }
}
