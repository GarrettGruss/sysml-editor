from . import util
from pkg.util import helper


def run(n):
    return helper(n) + util.helper(1)


class Service:
    def handle(self, v):
        return run(v)
