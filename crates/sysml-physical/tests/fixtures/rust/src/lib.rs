mod util;

use crate::util::helper;

pub fn run(n: i32) -> i32 {
    helper(n) * 2
}

pub struct Service;

impl Service {
    pub fn handle(&self, v: i32) -> i32 {
        run(v)
    }
}
