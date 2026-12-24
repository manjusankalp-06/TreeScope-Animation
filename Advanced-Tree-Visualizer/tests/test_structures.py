from __future__ import annotations

from dataclasses import dataclass
from typing import Callable, Iterable, List, Optional, Tuple
import pytest

# ---------- Red-Black Tree (CLRS insert + delete invariants) ----------
RED = 0
BLACK = 1


class RBNode:
    def __init__(self, value: int, color: int = RED) -> None:
        self.value = value
        self.color = color
        self.left: Optional["RBNode"] = None
        self.right: Optional["RBNode"] = None
        self.parent: Optional["RBNode"] = None


class RBTree:
    def __init__(self) -> None:
        self.NIL = RBNode(0, BLACK)
        self.NIL.left = self.NIL.right = self.NIL.parent = self.NIL
        self.root = self.NIL

    def left_rotate(self, x: RBNode) -> None:
        y = x.right
        assert y is not None and y is not self.NIL
        x.right = y.left
        if y.left is not self.NIL:
            assert y.left is not None
            y.left.parent = x
        y.parent = x.parent
        if x.parent is self.NIL:
            self.root = y
        elif x is x.parent.left:
            x.parent.left = y
        else:
            x.parent.right = y
        y.left = x
        x.parent = y

    def right_rotate(self, y: RBNode) -> None:
        x = y.left
        assert x is not None and x is not self.NIL
        y.left = x.right
        if x.right is not self.NIL:
            assert x.right is not None
            x.right.parent = y
        x.parent = y.parent
        if y.parent is self.NIL:
            self.root = x
        elif y is y.parent.right:
            y.parent.right = x
        else:
            y.parent.left = x
        x.right = y
        y.parent = x

    def insert(self, value: int) -> bool:
        p = self.NIL
        x = self.root
        while x is not self.NIL:
            p = x
            if value == x.value:
                return False
            x = x.left if value < x.value else x.right  # type: ignore[assignment]
        z = RBNode(value, RED)
        z.left = z.right = self.NIL
        z.parent = p
        if p is self.NIL:
            self.root = z
        elif value < p.value:
            p.left = z
        else:
            p.right = z
        self._insert_fix(z)
        return True

    def _insert_fix(self, z: RBNode) -> None:
        while z.parent and z.parent.color == RED:
            gp = z.parent.parent
            assert gp is not None
            if z.parent is gp.left:
                y = gp.right
                if y and y.color == RED:
                    z.parent.color = BLACK
                    y.color = BLACK
                    gp.color = RED
                    z = gp
                else:
                    if z is z.parent.right:
                        z = z.parent
                        self.left_rotate(z)
                    assert z.parent and z.parent.parent
                    z.parent.color = BLACK
                    z.parent.parent.color = RED
                    self.right_rotate(z.parent.parent)
            else:
                y = gp.left
                if y and y.color == RED:
                    z.parent.color = BLACK
                    y.color = BLACK
                    gp.color = RED
                    z = gp
                else:
                    if z is z.parent.left:
                        z = z.parent
                        self.right_rotate(z)
                    assert z.parent and z.parent.parent
                    z.parent.color = BLACK
                    z.parent.parent.color = RED
                    self.left_rotate(z.parent.parent)
        self.root.color = BLACK

    def _minimum(self, x: RBNode) -> RBNode:
        while x.left is not self.NIL:
            assert x.left is not None
            x = x.left
        return x

    def _transplant(self, u: RBNode, v: RBNode) -> None:
        assert u.parent is not None
        if u.parent is self.NIL:
            self.root = v
        elif u is u.parent.left:
            u.parent.left = v
        else:
            u.parent.right = v
        v.parent = u.parent

    def find(self, value: int) -> RBNode:
        x = self.root
        while x is not self.NIL and x.value != value:
            x = x.left if value < x.value else x.right  # type: ignore[assignment]
        return x

    def delete(self, value: int) -> bool:
        z = self.find(value)
        if z is self.NIL:
            return False
        y = z
        y_color = y.color
        if z.left is self.NIL:
            assert z.right is not None
            x = z.right
            self._transplant(z, z.right)
        elif z.right is self.NIL:
            assert z.left is not None
            x = z.left
            self._transplant(z, z.left)
        else:
            assert z.right is not None
            y = self._minimum(z.right)
            y_color = y.color
            assert y.right is not None
            x = y.right
            if y.parent is z:
                x.parent = y
            else:
                self._transplant(y, y.right)
                y.right = z.right
                y.right.parent = y
            self._transplant(z, y)
            y.left = z.left
            assert y.left is not None
            y.left.parent = y
            y.color = z.color
        if y_color == BLACK:
            self._delete_fix(x)
        return True

    def _delete_fix(self, x: RBNode) -> None:
        while x is not self.root and x.color == BLACK:
            parent = x.parent
            assert parent is not None
            if x is parent.left:
                w = parent.right
                assert w is not None
                if w.color == RED:
                    w.color = BLACK
                    parent.color = RED
                    self.left_rotate(parent)
                    w = parent.right
                    assert w is not None
                w_left_black = (w is self.NIL) or (w.left is None) or (w.left.color == BLACK)
                w_right_black = (w is self.NIL) or (w.right is None) or (w.right.color == BLACK)
                if w_left_black and w_right_black:
                    if w is not self.NIL:
                        w.color = RED
                    x = parent
                else:
                    if w.right is None or w.right.color == BLACK:
                        if w.left is not None and w.left is not self.NIL:
                            w.left.color = BLACK
                        if w is not self.NIL:
                            w.color = RED
                        self.right_rotate(w)
                        w = parent.right
                        assert w is not None
                    w.color = parent.color
                    parent.color = BLACK
                    if w.right is not None and w.right is not self.NIL:
                        w.right.color = BLACK
                    self.left_rotate(parent)
                    x = self.root
            else:
                w = parent.left
                assert w is not None
                if w.color == RED:
                    w.color = BLACK
                    parent.color = RED
                    self.right_rotate(parent)
                    w = parent.left
                    assert w is not None
                w_left_black = (w is self.NIL) or (w.left is None) or (w.left.color == BLACK)
                w_right_black = (w is self.NIL) or (w.right is None) or (w.right.color == BLACK)
                if w_left_black and w_right_black:
                    if w is not self.NIL:
                        w.color = RED
                    x = parent
                else:
                    if w.left is None or w.left.color == BLACK:
                        if w.right is not None and w.right is not self.NIL:
                            w.right.color = BLACK
                        if w is not self.NIL:
                            w.color = RED
                        self.left_rotate(w)
                        w = parent.left
                        assert w is not None
                    w.color = parent.color
                    parent.color = BLACK
                    if w.left is not None and w.left is not self.NIL:
                        w.left.color = BLACK
                    self.right_rotate(parent)
                    x = self.root
        x.color = BLACK
        self.NIL.color = BLACK

    def inorder(self) -> List[int]:
        out: List[int] = []

        def walk(n: Optional[RBNode]) -> None:
            if n is None or n is self.NIL:
                return
            walk(n.left)
            out.append(n.value)
            walk(n.right)

        walk(self.root)
        return out

    def assert_invariants(self) -> None:
        if self.root is self.NIL:
            return
        assert self.root.color == BLACK, "Root must be BLACK"

        def dfs(n: Optional[RBNode]) -> int:
            if n is None or n is self.NIL:
                return 1
            if n.color == RED:
                for ch in (n.left, n.right):
                    if ch is not None and ch is not self.NIL:
                        assert ch.color == BLACK, "Red node cannot have red child"
            if n.left is not None and n.left is not self.NIL:
                assert n.left.value < n.value, "BST order violated on left"
            if n.right is not None and n.right is not self.NIL:
                assert n.right.value > n.value, "BST order violated on right"
            lb = dfs(n.left)
            rb = dfs(n.right)
            assert lb == rb, f"Black-height mismatch at {n.value}: {lb} vs {rb}"
            return lb + (1 if n.color == BLACK else 0)

        dfs(self.root)


# ---------- AVL Tree ----------
class AVLNode:
    def __init__(self, value: int) -> None:
        self.value = value
        self.left: Optional["AVLNode"] = None
        self.right: Optional["AVLNode"] = None
        self.height = 1


class AVLTree:
    def __init__(self) -> None:
        self.root: Optional[AVLNode] = None

    @staticmethod
    def _h(n: Optional[AVLNode]) -> int:
        return n.height if n else 0

    @staticmethod
    def _fix(n: AVLNode) -> AVLNode:
        n.height = 1 + max(AVLTree._h(n.left), AVLTree._h(n.right))
        return n

    def _rot_right(self, y: AVLNode) -> AVLNode:
        x = y.left
        assert x is not None
        t = x.right
        x.right = y
        y.left = t
        self._fix(y)
        return self._fix(x)

    def _rot_left(self, x: AVLNode) -> AVLNode:
        y = x.right
        assert y is not None
        t = y.left
        y.left = x
        x.right = t
        self._fix(x)
        return self._fix(y)

    def _balance(self, n: AVLNode) -> AVLNode:
        self._fix(n)
        bf = self._h(n.left) - self._h(n.right)
        if bf > 1:
            assert n.left is not None
            if self._h(n.left.left) - self._h(n.left.right) < 0:
                n.left = self._rot_left(n.left)
            return self._rot_right(n)
        if bf < -1:
            assert n.right is not None
            if self._h(n.right.left) - self._h(n.right.right) > 0:
                n.right = self._rot_right(n.right)
            return self._rot_left(n)
        return n

    def insert(self, value: int) -> None:
        def rec(n: Optional[AVLNode], v: int) -> AVLNode:
            if n is None:
                return AVLNode(v)
            if v == n.value:
                return n
            if v < n.value:
                n.left = rec(n.left, v)
            else:
                n.right = rec(n.right, v)
            return self._balance(n)

        self.root = rec(self.root, value)

    def delete(self, value: int) -> None:
        def min_node(n: AVLNode) -> AVLNode:
            while n.left is not None:
                n = n.left
            return n

        def rec(n: Optional[AVLNode], v: int) -> Optional[AVLNode]:
            if n is None:
                return None
            if v < n.value:
                n.left = rec(n.left, v)
            elif v > n.value:
                n.right = rec(n.right, v)
            else:
                if n.left is None or n.right is None:
                    return n.left or n.right
                succ = min_node(n.right)
                n.value = succ.value
                n.right = rec(n.right, succ.value)
            return self._balance(n)

        self.root = rec(self.root, value)

    def inorder(self) -> List[int]:
        out: List[int] = []

        def walk(n: Optional[AVLNode]) -> None:
            if n is None:
                return
            walk(n.left)
            out.append(n.value)
            walk(n.right)

        walk(self.root)
        return out

    def assert_invariants(self) -> None:
        def dfs(n: Optional[AVLNode]) -> int:
            if n is None:
                return 0
            lh = dfs(n.left)
            rh = dfs(n.right)
            assert abs(lh - rh) <= 1, f"AVL balance violated at {n.value}"
            assert n.height == 1 + max(lh, rh)
            return n.height

        dfs(self.root)


# ---------- Interval Tree (AVL-balanced, max endpoint) ----------
class IntervalNode:
    def __init__(self, low: int, high: int) -> None:
        self.low = low
        self.high = high
        self.max = high
        self.left: Optional["IntervalNode"] = None
        self.right: Optional["IntervalNode"] = None
        self.height = 1


class IntervalTree:
    def __init__(self) -> None:
        self.root: Optional[IntervalNode] = None

    @staticmethod
    def _h(n: Optional[IntervalNode]) -> int:
        return n.height if n else 0

    @staticmethod
    def _update(n: IntervalNode) -> IntervalNode:
        n.height = 1 + max(IntervalTree._h(n.left), IntervalTree._h(n.right))
        n.max = max(
            n.high,
            n.left.max if n.left else float("-inf"),
            n.right.max if n.right else float("-inf"),
        )  # type: ignore[assignment]
        return n

    def _rot_right(self, y: IntervalNode) -> IntervalNode:
        x = y.left
        assert x is not None
        t = x.right
        x.right = y
        y.left = t
        self._update(y)
        return self._update(x)

    def _rot_left(self, x: IntervalNode) -> IntervalNode:
        y = x.right
        assert y is not None
        t = y.left
        y.left = x
        x.right = t
        self._update(x)
        return self._update(y)

    def _balance(self, n: IntervalNode) -> IntervalNode:
        self._update(n)
        bf = self._h(n.left) - self._h(n.right)
        if bf > 1:
            assert n.left is not None
            if self._h(n.left.left) < self._h(n.left.right):
                n.left = self._rot_left(n.left)
            return self._rot_right(n)
        if bf < -1:
            assert n.right is not None
            if self._h(n.right.right) < self._h(n.right.left):
                n.right = self._rot_right(n.right)
            return self._rot_left(n)
        return n

    def insert(self, low: int, high: int) -> None:
        def rec(n: Optional[IntervalNode], lo: int, hi: int) -> IntervalNode:
            if n is None:
                return IntervalNode(lo, hi)
            if lo < n.low or (lo == n.low and hi < n.high):
                n.left = rec(n.left, lo, hi)
            elif lo != n.low or hi != n.high:
                n.right = rec(n.right, lo, hi)
            else:
                return n
            return self._balance(n)

        self.root = rec(self.root, low, high)

    def search_overlaps(self, low: int, high: int) -> List[Tuple[int, int]]:
        hits: List[Tuple[int, int]] = []

        def rec(n: Optional[IntervalNode]) -> None:
            if n is None:
                return
            if n.low <= high and n.high >= low:
                hits.append((n.low, n.high))
            if n.left and n.left.max >= low:
                rec(n.left)
            if n.right and n.low <= high:
                rec(n.right)

        rec(self.root)
        return hits


# ---------- Segment Tree (Range Sum + Point Update) ----------
class SegmentTree:
    def __init__(self, arr: List[int]) -> None:
        self.arr = list(arr)
        self.n = len(arr)
        self.tree = [0] * (4 * max(1, self.n))
        if self.n:
            self._build(1, 0, self.n - 1)

    def _build(self, idx: int, l: int, r: int) -> None:
        if l == r:
            self.tree[idx] = self.arr[l]
            return
        m = (l + r) // 2
        self._build(idx * 2, l, m)
        self._build(idx * 2 + 1, m + 1, r)
        self.tree[idx] = self.tree[idx * 2] + self.tree[idx * 2 + 1]

    def query(self, ql: int, qr: int) -> int:
        def rec(idx: int, l: int, r: int) -> int:
            if qr < l or ql > r:
                return 0
            if ql <= l and r <= qr:
                return self.tree[idx]
            m = (l + r) // 2
            return rec(idx * 2, l, m) + rec(idx * 2 + 1, m + 1, r)

        return rec(1, 0, self.n - 1)

    def update(self, pos: int, val: int) -> None:
        def rec(idx: int, l: int, r: int) -> None:
            if l == r:
                self.arr[pos] = val
                self.tree[idx] = val
                return
            m = (l + r) // 2
            if pos <= m:
                rec(idx * 2, l, m)
            else:
                rec(idx * 2 + 1, m + 1, r)
            self.tree[idx] = self.tree[idx * 2] + self.tree[idx * 2 + 1]

        rec(1, 0, self.n - 1)


# ---------- Disjoint Set Union (Path Compression + Union by Rank) ----------
class DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x: int) -> int:
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])
        return self.parent[x]

    def union(self, a: int, b: int) -> bool:
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1
        return True


# ---------- Tests ----------
def test_rb_insert_and_delete_invariants() -> None:
    tree = RBTree()
    values = [10, 20, 30, 15, 25, 5, 1, 40, 12, 324, 42, 2, 3, 452]
    for v in values:
        assert tree.insert(v) is True
        tree.assert_invariants()
    assert tree.insert(20) is False  # duplicates rejected
    assert tree.inorder() == sorted(values)

    for v in [20, 5, 324, 10, 452]:
        assert tree.delete(v) is True
        tree.assert_invariants()
    assert tree.delete(9999) is False


def test_avl_insert_and_delete_balance() -> None:
    avl = AVLTree()
    seq = [30, 20, 40, 10, 25, 35, 50, 5, 2, 1]
    for v in seq:
        avl.insert(v)
        avl.assert_invariants()
    assert avl.inorder() == sorted(seq)

    for v in [30, 10, 50]:
        avl.delete(v)
        avl.assert_invariants()
    assert avl.inorder() == sorted(x for x in seq if x not in {30, 10, 50})


def test_interval_tree_overlaps() -> None:
    it = IntervalTree()
    intervals = [(15, 20), (10, 30), (17, 19), (5, 20), (12, 15), (30, 40)]
    for lo, hi in intervals:
        it.insert(lo, hi)

    hits = set(it.search_overlaps(14, 16))
    expected = {
        (lo, hi) for lo, hi in intervals if lo <= 16 and hi >= 14
    }
    assert hits == expected
    assert it.search_overlaps(100, 200) == []


def test_segment_tree_query_and_update() -> None:
    st = SegmentTree([1, 3, 5, 7, 9, 11])
    assert st.query(1, 3) == 15
    assert st.query(0, 5) == 36
    st.update(2, 10)
    assert st.query(1, 3) == 20
    assert st.query(2, 2) == 10


def test_dsu_union_find() -> None:
    dsu = DSU(7)
    assert dsu.union(0, 1) is True
    assert dsu.union(2, 3) is True
    assert dsu.union(0, 2) is True
    assert dsu.union(0, 3) is False  # already connected
    assert dsu.find(0) == dsu.find(3)
    assert dsu.find(4) != dsu.find(0)