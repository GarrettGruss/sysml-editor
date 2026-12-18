// Allocations of logical elements to physical ones (hand-maintained, D176).
// source and target are e_ IDs from .sysml/ids.json: a rename or move keeps them valid.
// targetPath and targetSymbol only name the target in messages if it is removed.
package Allocations {
    private import Physical::*;
    allocation a_e_0eqtnhb2c34e_95f2e2b0 {
        @Allocation { source = "e_0eqtnhb2c34e"; target = "e_dnbv3zvswre5"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_0eqtnhb2c34e_74d64b38 {
        @Allocation { source = "e_0eqtnhb2c34e"; target = "e_k2repve83w2b"; targetPath = "src/client/plan-requests.ts"; targetSymbol = "src/client/plan-requests"; }
    }
    allocation a_e_2m0qdk8qv1j7_0615409d {
        @Allocation { source = "e_2m0qdk8qv1j7"; target = "e_ry5nreazcng0"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check::check_project"; }
    }
    allocation a_e_33xcez83yecn_cf1d1df0 {
        @Allocation { source = "e_33xcez83yecn"; targetGlob = "src/requirements/**"; }
    }
    allocation a_e_33xcez83yecn_b18063f0 {
        @Allocation { source = "e_33xcez83yecn"; targetGlob = "src/webview/requirements/**"; }
    }
    allocation a_e_3nem8krbtp4d_08f022fe {
        @Allocation { source = "e_3nem8krbtp4d"; target = "e_14mtrhdkccnh"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename::plan_rename"; }
    }
    allocation a_e_3nem8krbtp4d_5420d50d {
        @Allocation { source = "e_3nem8krbtp4d"; target = "e_3hf19yvbh4y6"; targetPath = "src/edit/index.ts"; targetSymbol = "src/edit"; }
    }
    allocation a_e_3nem8krbtp4d_d0938b61 {
        @Allocation { source = "e_3nem8krbtp4d"; target = "e_4pxef118yr4s"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_4m5v1rkdq8fg_bb3e1293 {
        @Allocation { source = "e_4m5v1rkdq8fg"; targetGlob = "crates/sysml-physical/src/**"; }
    }
    allocation a_e_4m5v1rkdq8fg_c1dcaef9 {
        @Allocation { source = "e_4m5v1rkdq8fg"; target = "e_h687yydxpsmn"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_4m5v1rkdq8fg_d189cd9f {
        @Allocation { source = "e_4m5v1rkdq8fg"; target = "e_kvgw3w4c8y35"; targetPath = "crates/sysml-core/src/glob.rs"; targetSymbol = "crates::sysml-core::glob"; }
    }
    allocation a_e_52raawkftvgf_63966217 {
        @Allocation { source = "e_52raawkftvgf"; targetGlob = "crates/sysml-ls/src/**"; }
    }
    allocation a_e_7066yz9cwfs8_4b4c24ea {
        @Allocation { source = "e_7066yz9cwfs8"; target = "e_jh79q0gb6b92"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run::extract_to_disk"; }
    }
    allocation a_e_78frm9w6hfcp_b259fc87 {
        @Allocation { source = "e_78frm9w6hfcp"; target = "e_fhkjkgjrz6k9"; targetPath = "crates/sysml-core/src/parser/mod.rs"; targetSymbol = "crates::sysml-core::parser::parse"; }
    }
    allocation a_e_78frm9w6hfcp_8bb127ca {
        @Allocation { source = "e_78frm9w6hfcp"; target = "e_hvj2rb3c98r6"; targetPath = "src/parser/parse.ts"; targetSymbol = "src/parser/parse#parse"; }
    }
    allocation a_e_7e8j43pn6ard_307603bd {
        @Allocation { source = "e_7e8j43pn6ard"; target = "e_n67me1jr38dd"; targetPath = "src/webview/diagram/selection-layout.ts"; targetSymbol = "src/webview/diagram/selection-layout#layoutSelection"; }
    }
    allocation a_e_7e8j43pn6ard_b76810f2 {
        @Allocation { source = "e_7e8j43pn6ard"; target = "e_r26v7n9ehx94"; targetPath = "src/webview/diagram/sequence-layout.ts"; targetSymbol = "src/webview/diagram/sequence-layout#layoutSequence"; }
    }
    allocation a_e_7e8j43pn6ard_b53a3010 {
        @Allocation { source = "e_7e8j43pn6ard"; target = "e_vpmp53bfemkd"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout#layoutDiagram"; }
    }
    allocation a_e_7f0xr99w1kjg_c179b56a {
        @Allocation { source = "e_7f0xr99w1kjg"; target = "e_e7a96yb53p4r"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_7f0xr99w1kjg_b0ebeabe {
        @Allocation { source = "e_7f0xr99w1kjg"; target = "e_ns7b9ch2b972"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_7f0xr99w1kjg_96f91850 {
        @Allocation { source = "e_7f0xr99w1kjg"; target = "e_zajzrf62d8zj"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction"; }
    }
    allocation a_e_7kcnzhsdq2et_497f03bb {
        @Allocation { source = "e_7kcnzhsdq2et"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_7kcnzhsdq2et_e950c90a {
        @Allocation { source = "e_7kcnzhsdq2et"; targetGlob = "src/model/antlr-*.ts"; }
    }
    allocation a_e_7kcnzhsdq2et_2d3dcb95 {
        @Allocation { source = "e_7kcnzhsdq2et"; targetGlob = "src/parser/**"; }
    }
    allocation a_e_7kcnzhsdq2et_f957fb64 {
        @Allocation { source = "e_7kcnzhsdq2et"; target = "e_29wbj3zk4y4s"; targetPath = "src/model/keywords.ts"; targetSymbol = "src/model/keywords"; }
    }
    allocation a_e_7kcnzhsdq2et_e3b59839 {
        @Allocation { source = "e_7kcnzhsdq2et"; target = "e_4nbaf6pbch9a"; targetPath = "crates/sysml-core/src/syntax_kind.rs"; targetSymbol = "crates::sysml-core::syntax_kind"; }
    }
    allocation a_e_7kcnzhsdq2et_ed626191 {
        @Allocation { source = "e_7kcnzhsdq2et"; target = "e_a2arthxn49z0"; targetPath = "crates/sysml-core/src/lexer.rs"; targetSymbol = "crates::sysml-core::lexer"; }
    }
    allocation a_e_7kcnzhsdq2et_765df9bd {
        @Allocation { source = "e_7kcnzhsdq2et"; target = "e_dj2zz4nb77qp"; targetPath = "crates/sysml-core/src/cst.rs"; targetSymbol = "crates::sysml-core::cst"; }
    }
    allocation a_e_8qjr2esg8nng_13565400 {
        @Allocation { source = "e_8qjr2esg8nng"; target = "e_6x2y0b1mdyz3"; targetPath = "src/diagram/write-file.ts"; targetSymbol = "src/diagram/write-file"; }
    }
    allocation a_e_8qjr2esg8nng_d1f37962 {
        @Allocation { source = "e_8qjr2esg8nng"; target = "e_9fxre6szcd31"; targetPath = "src/diagram/format.ts"; targetSymbol = "src/diagram/format"; }
    }
    allocation a_e_8qjr2esg8nng_f6930e8e {
        @Allocation { source = "e_8qjr2esg8nng"; target = "e_z5aadkk42bfx"; targetPath = "crates/sysml-core/src/diagram/mod.rs"; targetSymbol = "crates::sysml-core::diagram::read"; }
    }
    allocation a_e_afjgmq46nx79_e1d38ed8 {
        @Allocation { source = "e_afjgmq46nx79"; target = "e_j79kpe1dmk5e"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::run"; }
    }
    allocation a_e_afjgmq46nx79_f111bf96 {
        @Allocation { source = "e_afjgmq46nx79"; target = "e_mcfdzb4t78j3"; targetPath = "crates/sysml-cli/src/main.rs"; targetSymbol = "crates::sysml-cli"; }
    }
    allocation a_e_anedzqfvjen8_d16177b9 {
        @Allocation { source = "e_anedzqfvjen8"; target = "e_aj4jfqez32ew"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest"; }
    }
    allocation a_e_anedzqfvjen8_0bfaaa41 {
        @Allocation { source = "e_anedzqfvjen8"; target = "e_j6kmp68jarak"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_anedzqfvjen8_dc100bdd {
        @Allocation { source = "e_anedzqfvjen8"; target = "e_jgj4fqcbd561"; targetPath = "crates/sysml-core/src/dependencies.rs"; targetSymbol = "crates::sysml-core::dependencies"; }
    }
    allocation a_e_anedzqfvjen8_e9dd15f7 {
        @Allocation { source = "e_anedzqfvjen8"; target = "e_mbsag4xswhwg"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_anedzqfvjen8_9b6e726f {
        @Allocation { source = "e_anedzqfvjen8"; target = "e_n2h4va04vc5f"; targetPath = "crates/sysml-core/src/resolver.rs"; targetSymbol = "crates::sysml-core::resolver"; }
    }
    allocation a_e_anedzqfvjen8_ba2c1039 {
        @Allocation { source = "e_anedzqfvjen8"; target = "e_s7rbcy31gts1"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock"; }
    }
    allocation a_e_az281q7sjn34_07882110 {
        @Allocation { source = "e_az281q7sjn34"; target = "e_hhnh4m17029n"; targetPath = "src/agent-tools/editor-surfaces.ts"; targetSymbol = "src/agent-tools/editor-surfaces"; }
    }
    allocation a_e_bnbny81snf92_ea40dfd8 {
        @Allocation { source = "e_bnbny81snf92"; targetGlob = "src/diagram/*.ts"; }
    }
    allocation a_e_c3qxnsjw5g8r_54a1c11d {
        @Allocation { source = "e_c3qxnsjw5g8r"; target = "e_hx4a4b7zymjh"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_stdio"; }
    }
    allocation a_e_c5d53bfkf01w_29bfab5a {
        @Allocation { source = "e_c5d53bfkf01w"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_c5d53bfkf01w_aa29d463 {
        @Allocation { source = "e_c5d53bfkf01w"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_c5d53bfkf01w_d9a04f62 {
        @Allocation { source = "e_c5d53bfkf01w"; targetGlob = "crates/sysml-core/src/snapshot*.rs"; }
    }
    allocation a_e_c5d53bfkf01w_ecb4e6e1 {
        @Allocation { source = "e_c5d53bfkf01w"; targetGlob = "src/model/**"; }
    }
    allocation a_e_c5d53bfkf01w_8d2004e3 {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_1fz3gkwzbezg"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_c5d53bfkf01w_33944e61 {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_54fevhh84h45"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_c5d53bfkf01w_062d948b {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_af4dzhytt3xj"; targetPath = "crates/sysml-core/src/pipeline.rs"; targetSymbol = "crates::sysml-core::pipeline"; }
    }
    allocation a_e_c5d53bfkf01w_449d54ef {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_bs9951pav0d9"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_c5d53bfkf01w_b6cfc0b1 {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_cvf4vcgkdknn"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_c5d53bfkf01w_eda3a761 {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_k5ntvtwjjmsy"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist"; }
    }
    allocation a_e_c5d53bfkf01w_086e5475 {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_qnd6sq4sns5c"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_c5d53bfkf01w_ebe7c0e9 {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_r14dtsztzsa0"; targetPath = "crates/sysml-core/src/cache.rs"; targetSymbol = "crates::sysml-core::cache"; }
    }
    allocation a_e_c5d53bfkf01w_36f688bd {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_rqphv2j1hc7w"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_c5d53bfkf01w_f2876cf0 {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_wpva58z44313"; targetPath = "src/edit/related.ts"; targetSymbol = "src/edit/related"; }
    }
    allocation a_e_c5d53bfkf01w_6a856469 {
        @Allocation { source = "e_c5d53bfkf01w"; target = "e_z74p362w94z9"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_ckw3ewc2zp8j_fa233601 {
        @Allocation { source = "e_ckw3ewc2zp8j"; targetGlob = "src/webview/diagram/**"; }
    }
    allocation a_e_dhf4ybtdvjvq_95a615c6 {
        @Allocation { source = "e_dhf4ybtdvjvq"; target = "e_7zzsdk32pqnz"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_dhf4ybtdvjvq_564e7354 {
        @Allocation { source = "e_dhf4ybtdvjvq"; target = "e_ddfq629zcyqq"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session"; }
    }
    allocation a_e_dkf0s31qe2nx_d40a920b {
        @Allocation { source = "e_dkf0s31qe2nx"; target = "e_7c2c7t9n8hyw"; targetPath = "src/model/index.ts"; targetSymbol = "src/model"; }
    }
    allocation a_e_dkf0s31qe2nx_1fcfae28 {
        @Allocation { source = "e_dkf0s31qe2nx"; target = "e_whdjf3hmg4yw"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace::index_tree"; }
    }
    allocation a_e_dm3xatb9h9tt_e9bd6dc3 {
        @Allocation { source = "e_dm3xatb9h9tt"; target = "e_5r0re854z601"; targetPath = "crates/sysml-core/src/tools/dodaf_gen.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_gen::generate"; }
    }
    allocation a_e_dm3xatb9h9tt_7ad0106b {
        @Allocation { source = "e_dm3xatb9h9tt"; target = "e_zxnxmc4n7x7r"; targetPath = "src/dodaf/generate.ts"; targetSymbol = "src/dodaf/generate#generateDocument"; }
    }
    allocation a_e_e1ney2rd0gnd_8f4768d4 {
        @Allocation { source = "e_e1ney2rd0gnd"; targetGlob = "crates/sysml-core/src/tools/*_model.rs"; }
    }
    allocation a_e_e1ney2rd0gnd_3e36389f {
        @Allocation { source = "e_e1ney2rd0gnd"; targetGlob = "crates/sysml-core/src/tools/*_tool*.rs"; }
    }
    allocation a_e_e1ney2rd0gnd_e4805c0f {
        @Allocation { source = "e_e1ney2rd0gnd"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_e1ney2rd0gnd_27255b72 {
        @Allocation { source = "e_e1ney2rd0gnd"; target = "e_2kvnznjfwsh1"; targetPath = "crates/sysml-core/src/tools/mod.rs"; targetSymbol = "crates::sysml-core::tools"; }
    }
    allocation a_e_e1ney2rd0gnd_3c340600 {
        @Allocation { source = "e_e1ney2rd0gnd"; target = "e_93r4vgvrjv9m"; targetPath = "crates/sysml-core/src/tools/service.rs"; targetSymbol = "crates::sysml-core::tools::service"; }
    }
    allocation a_e_e1ney2rd0gnd_8108a746 {
        @Allocation { source = "e_e1ney2rd0gnd"; target = "e_rd2k58ar6k6s"; targetPath = "crates/sysml-core/src/tools/schema.rs"; targetSymbol = "crates::sysml-core::tools::schema"; }
    }
    allocation a_e_e1ney2rd0gnd_3abd84b2 {
        @Allocation { source = "e_e1ney2rd0gnd"; target = "e_styg52whhzzh"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_e1ney2rd0gnd_22ec104d {
        @Allocation { source = "e_e1ney2rd0gnd"; target = "e_tp0gbgc53yyj"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_e1ney2rd0gnd_c7d24c6c {
        @Allocation { source = "e_e1ney2rd0gnd"; target = "e_zfej6smhys6k"; targetPath = "crates/sysml-core/src/tools/write.rs"; targetSymbol = "crates::sysml-core::tools::write"; }
    }
    allocation a_e_e4hq9fn7nj14_d16177b9 {
        @Allocation { source = "e_e4hq9fn7nj14"; target = "e_aj4jfqez32ew"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest"; }
    }
    allocation a_e_e4hq9fn7nj14_0bfaaa41 {
        @Allocation { source = "e_e4hq9fn7nj14"; target = "e_j6kmp68jarak"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_e4hq9fn7nj14_9b6e726f {
        @Allocation { source = "e_e4hq9fn7nj14"; target = "e_n2h4va04vc5f"; targetPath = "crates/sysml-core/src/resolver.rs"; targetSymbol = "crates::sysml-core::resolver"; }
    }
    allocation a_e_eddqjh8zkwc8_831a0b40 {
        @Allocation { source = "e_eddqjh8zkwc8"; target = "e_6ep2gv1jhhk5"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_eddqjh8zkwc8_c88e4680 {
        @Allocation { source = "e_eddqjh8zkwc8"; target = "e_rnr7gnsae44v"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_ehzm1j2waez6_d0938b61 {
        @Allocation { source = "e_ehzm1j2waez6"; target = "e_4pxef118yr4s"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_ehzm1j2waez6_cf1b6cb4 {
        @Allocation { source = "e_ehzm1j2waez6"; target = "e_anggsdfqbdqa"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit::plan_json"; }
    }
    allocation a_e_fdbkh77q7p03_41289d20 {
        @Allocation { source = "e_fdbkh77q7p03"; targetGlob = "crates/sysml-core/src/tools/dodaf*.rs"; }
    }
    allocation a_e_fdbkh77q7p03_fdb319ca {
        @Allocation { source = "e_fdbkh77q7p03"; targetGlob = "src/dodaf/**"; }
    }
    allocation a_e_gg9nmjfn852k_799e63f8 {
        @Allocation { source = "e_gg9nmjfn852k"; targetGlob = "src/tree/**"; }
    }
    allocation a_e_gg9nmjfn852k_0c5aa883 {
        @Allocation { source = "e_gg9nmjfn852k"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_gg9nmjfn852k_14b7de24 {
        @Allocation { source = "e_gg9nmjfn852k"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_gg9nmjfn852k_f870a033 {
        @Allocation { source = "e_gg9nmjfn852k"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_hctbhsrt7ypn_461aa2df {
        @Allocation { source = "e_hctbhsrt7ypn"; targetGlob = "crates/sysml-core/src/diagram/**"; }
    }
    allocation a_e_hctbhsrt7ypn_13565400 {
        @Allocation { source = "e_hctbhsrt7ypn"; target = "e_6x2y0b1mdyz3"; targetPath = "src/diagram/write-file.ts"; targetSymbol = "src/diagram/write-file"; }
    }
    allocation a_e_hctbhsrt7ypn_d1f37962 {
        @Allocation { source = "e_hctbhsrt7ypn"; target = "e_9fxre6szcd31"; targetPath = "src/diagram/format.ts"; targetSymbol = "src/diagram/format"; }
    }
    allocation a_e_hctbhsrt7ypn_26ab8304 {
        @Allocation { source = "e_hctbhsrt7ypn"; target = "e_f243emebd0d0"; targetPath = "src/diagram/write-uri.ts"; targetSymbol = "src/diagram/write-uri"; }
    }
    allocation a_e_jrq8yg39xzrt_3fdbd358 {
        @Allocation { source = "e_jrq8yg39xzrt"; target = "e_jh9h8xs9rbqk"; targetPath = "src/diagnostics/publisher.ts"; targetSymbol = "src/diagnostics/publisher"; }
    }
    allocation a_e_jrq8yg39xzrt_698a79dc {
        @Allocation { source = "e_jrq8yg39xzrt"; target = "e_vvhmrdgxp3r6"; targetPath = "src/diagnostics/diagram-publisher.ts"; targetSymbol = "src/diagnostics/diagram-publisher"; }
    }
    allocation a_e_mtakt35nhq42_18d6be1a {
        @Allocation { source = "e_mtakt35nhq42"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_mtakt35nhq42_0817a8d3 {
        @Allocation { source = "e_mtakt35nhq42"; targetGlob = "src/model-service/**"; }
    }
    allocation a_e_mtakt35nhq42_1bbd3b39 {
        @Allocation { source = "e_mtakt35nhq42"; targetGlob = "src/workspace/**"; }
    }
    allocation a_e_mtakt35nhq42_2773c1e0 {
        @Allocation { source = "e_mtakt35nhq42"; target = "e_bcgdgypmcs2k"; targetPath = "src/parse-worker.ts"; targetSymbol = "src/parse-worker"; }
    }
    allocation a_e_n534m10cxdwe_00ae5db8 {
        @Allocation { source = "e_n534m10cxdwe"; target = "e_gysw5ge5sdtv"; targetPath = "src/model-service/undo.ts"; targetSymbol = "src/model-service/undo"; }
    }
    allocation a_e_n534m10cxdwe_a5c732b0 {
        @Allocation { source = "e_n534m10cxdwe"; target = "e_hy6v3j0c0v8x"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_n534m10cxdwe_d1c33fdb {
        @Allocation { source = "e_n534m10cxdwe"; target = "e_wjt49dqcnxhm"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless"; }
    }
    allocation a_e_n5c1adjy2kc1_dbd9e69f {
        @Allocation { source = "e_n5c1adjy2kc1"; targetGlob = "src/mcp/bridge-*.ts"; }
    }
    allocation a_e_n5c1adjy2kc1_ea056448 {
        @Allocation { source = "e_n5c1adjy2kc1"; target = "e_d0qfg83nz062"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_n5c1adjy2kc1_aa2cce7f {
        @Allocation { source = "e_n5c1adjy2kc1"; target = "e_dep5m69j9e7a"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_pc2qaame3mc1_27f5d402 {
        @Allocation { source = "e_pc2qaame3mc1"; target = "e_dt14jt4a8aqm"; targetPath = "src/command-events.ts"; targetSymbol = "src/command-events"; }
    }
    allocation a_e_pc2qaame3mc1_a44ba368 {
        @Allocation { source = "e_pc2qaame3mc1"; target = "e_n4fx59bxw5rw"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_pc2qaame3mc1_642870e0 {
        @Allocation { source = "e_pc2qaame3mc1"; target = "e_v9rp3mdmnadr"; targetPath = "src/agent-ui-driver.ts"; targetSymbol = "src/agent-ui-driver"; }
    }
    allocation a_e_q222wpph7c7y_c1c27b90 {
        @Allocation { source = "e_q222wpph7c7y"; targetGlob = "src/mcp/server*.ts"; }
    }
    allocation a_e_q222wpph7c7y_bdbc4b00 {
        @Allocation { source = "e_q222wpph7c7y"; target = "e_1eb4w0c9vevm"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_q222wpph7c7y_d7e04c30 {
        @Allocation { source = "e_q222wpph7c7y"; target = "e_rp1x065tyagm"; targetPath = "src/agent-channels.ts"; targetSymbol = "src/agent-channels"; }
    }
    allocation a_e_q222wpph7c7y_144b3e48 {
        @Allocation { source = "e_q222wpph7c7y"; target = "e_wqgq5jk2nch4"; targetPath = "src/agent-integration.ts"; targetSymbol = "src/agent-integration"; }
    }
    allocation a_e_q222wpph7c7y_f08569f8 {
        @Allocation { source = "e_q222wpph7c7y"; target = "e_xskgpks23nd2"; targetPath = "src/mcp/discovery.ts"; targetSymbol = "src/mcp/discovery"; }
    }
    allocation a_e_qaxs7zbnwayb_7f7dd286 {
        @Allocation { source = "e_qaxs7zbnwayb"; target = "e_2ayyfvn5b3wq"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_qzfgh1ybtmkb_dbd1afc5 {
        @Allocation { source = "e_qzfgh1ybtmkb"; targetGlob = "src/client/**"; }
    }
    allocation a_e_qzfgh1ybtmkb_927ec3ec {
        @Allocation { source = "e_qzfgh1ybtmkb"; target = "e_sthtber2g1mx"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_r5yj6ssc1svk_5db32baa {
        @Allocation { source = "e_r5yj6ssc1svk"; targetGlob = "crates/sysml-cli/src/**"; }
    }
    allocation a_e_rye0bjjhxrzr_e4f516c0 {
        @Allocation { source = "e_rye0bjjhxrzr"; target = "e_3e90e2jwmx7w"; targetPath = "src/mcp/bridge-core.ts"; targetSymbol = "src/mcp/bridge-core"; }
    }
    allocation a_e_rye0bjjhxrzr_02149c93 {
        @Allocation { source = "e_rye0bjjhxrzr"; target = "e_fcbqp2jxedwj"; targetPath = "src/mcp/bridge-main.ts"; targetSymbol = "src/mcp/bridge-main#runBridge"; }
    }
    allocation a_e_s16g0n1e9cav_48c97aa8 {
        @Allocation { source = "e_s16g0n1e9cav"; target = "e_fb6med0p9d2w"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_s16g0n1e9cav_abd2c2d4 {
        @Allocation { source = "e_s16g0n1e9cav"; target = "e_g0z9gzy1twwq"; targetPath = "src/markdown/preview.ts"; targetSymbol = "src/markdown/preview"; }
    }
    allocation a_e_s16g0n1e9cav_ac23e648 {
        @Allocation { source = "e_s16g0n1e9cav"; target = "e_j7knzzdt0dcm"; targetPath = "src/markdown/plugin.ts"; targetSymbol = "src/markdown/plugin"; }
    }
    allocation a_e_t68nmzbwbxvj_0409cd46 {
        @Allocation { source = "e_t68nmzbwbxvj"; target = "e_a18d2q8gwn4b"; targetPath = "src/mcp/server.ts"; targetSymbol = "src/mcp/server#startMcpServer"; }
    }
    allocation a_e_t68nmzbwbxvj_ab1d17ca {
        @Allocation { source = "e_t68nmzbwbxvj"; target = "e_ecq5nr0r0308"; targetPath = "crates/sysml-core/src/tools/mod.rs"; targetSymbol = "crates::sysml-core::tools::call"; }
    }
    allocation a_e_t68nmzbwbxvj_e60b3dd2 {
        @Allocation { source = "e_t68nmzbwbxvj"; target = "e_qq7ejz66b1jj"; targetPath = "src/agent-tools/index.ts"; targetSymbol = "src/agent-tools#callTool"; }
    }
    allocation a_e_v7ymzedj4xm4_7b3dd0ce {
        @Allocation { source = "e_v7ymzedj4xm4"; target = "e_225wsg1nvfsv"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_ws8zeagpq8c0_ed89dbef {
        @Allocation { source = "e_ws8zeagpq8c0"; targetGlob = "src/markdown/**"; }
    }
    allocation a_e_ws8zeagpq8c0_07a4c1ef {
        @Allocation { source = "e_ws8zeagpq8c0"; targetGlob = "src/webview/markdown/**"; }
    }
    allocation a_e_ye944dbnbh33_60404c7f {
        @Allocation { source = "e_ye944dbnbh33"; target = "e_15mxzx3jwgz6"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run::check_dir"; }
    }
    allocation a_e_ye944dbnbh33_f93634ff {
        @Allocation { source = "e_ye944dbnbh33"; target = "e_5cs19rcfc0hk"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check::check"; }
    }
    allocation a_e_yxbsx7dma8sq_6f9dfcda {
        @Allocation { source = "e_yxbsx7dma8sq"; targetGlob = "crates/sysml-core/src/edit/**"; }
    }
    allocation a_e_yxbsx7dma8sq_a875baf8 {
        @Allocation { source = "e_yxbsx7dma8sq"; targetGlob = "src/edit/**"; }
    }
    allocation a_e_yzme3p6xddxh_3fc9ede0 {
        @Allocation { source = "e_yzme3p6xddxh"; target = "e_tfkea0y93kh6"; targetPath = "src/diagnostics/spec-rules.ts"; targetSymbol = "src/diagnostics/spec-rules"; }
    }
    allocation a_e_yzme3p6xddxh_d08f2c2b {
        @Allocation { source = "e_yzme3p6xddxh"; target = "e_z1980rqzagm5"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate::validate_document"; }
    }
    allocation a_e_zmkphhqzvxv9_ded0e785 {
        @Allocation { source = "e_zmkphhqzvxv9"; targetGlob = "src/agent-tools/ui-*.ts"; }
    }
    allocation a_e_zmkphhqzvxv9_f431b52c {
        @Allocation { source = "e_zmkphhqzvxv9"; target = "e_5t9c4yv5vzen"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_zmkphhqzvxv9_27f5d402 {
        @Allocation { source = "e_zmkphhqzvxv9"; target = "e_dt14jt4a8aqm"; targetPath = "src/command-events.ts"; targetSymbol = "src/command-events"; }
    }
    allocation a_e_zmkphhqzvxv9_07882110 {
        @Allocation { source = "e_zmkphhqzvxv9"; target = "e_hhnh4m17029n"; targetPath = "src/agent-tools/editor-surfaces.ts"; targetSymbol = "src/agent-tools/editor-surfaces"; }
    }
    allocation a_e_zmkphhqzvxv9_7c234a96 {
        @Allocation { source = "e_zmkphhqzvxv9"; target = "e_m9yg77jsj9ks"; targetPath = "src/diagram/gesture-drop.ts"; targetSymbol = "src/diagram/gesture-drop"; }
    }
    allocation a_e_zmkphhqzvxv9_642870e0 {
        @Allocation { source = "e_zmkphhqzvxv9"; target = "e_v9rp3mdmnadr"; targetPath = "src/agent-ui-driver.ts"; targetSymbol = "src/agent-ui-driver"; }
    }
}
