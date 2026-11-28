function splitLines(text) {
  const len = text.length;
  if (len === 0) return [];
  const lines = [];
  let start = 0;
  let idx = text.indexOf('\n', start);
  while (idx !== -1) {
    lines.push(text.slice(start, idx + 1));
    start = idx + 1;
    idx = text.indexOf('\n', start);
  }
  if (start < len) lines.push(text.slice(start));
  return lines;
}

function myersOps(oldIds, newIds) {
  const N = oldIds.length;
  const M = newIds.length;
  if (N === 0) {
    const ops = [];
    if (M > 0) ops.push({ type: 1, count: M });
    return ops;
  }
  if (M === 0) {
    return [{ type: -1, count: N }];
  }

  const maxD = N + M;
  const off = maxD;
  const V = new Int32Array(2 * maxD + 1);
  V.fill(-1);

  let x0 = 0;
  while (x0 < N && x0 < M && oldIds[x0] === newIds[x0]) x0++;
  V[off] = x0;
  if (x0 === N && x0 === M) {
    return [{ type: 0, count: N }];
  }

  const trace = [];
  trace.push(Int32Array.of(x0));

  let foundD = -1;
  for (let d = 1; d <= maxD; d++) {
    for (let k = -d; k <= d; k += 2) {
      let xDel = -1;
      if (k > -d) {
        const prev = V[off + k - 1];
        if (prev >= 0) {
          const cand = prev + 1;
          if (cand <= N && cand - k <= M) xDel = cand;
        }
      }
      let xIns = -1;
      if (k < d) {
        const prev = V[off + k + 1];
        if (prev >= 0 && prev <= N && prev - k <= M) xIns = prev;
      }

      let x;
      if (xDel >= 0 && xIns >= 0) {
        x = xDel >= xIns ? xDel : xIns;
      } else if (xDel >= 0) {
        x = xDel;
      } else if (xIns >= 0) {
        x = xIns;
      } else {
        V[off + k] = -1;
        continue;
      }

      let y = x - k;
      while (x < N && y < M && oldIds[x] === newIds[y]) {
        x++;
        y++;
      }
      V[off + k] = x;

      if (x === N && y === M) {
        foundD = d;
        break;
      }
    }
    if (foundD !== -1) break;
    trace.push(V.slice(off - d, off + d + 1));
  }

  const revOps = [];
  let x = N;
  let y = M;
  for (let d = foundD; d >= 1; d--) {
    const prevV = trace[d - 1];
    const k = x - y;
    const prevOff = d - 1;

    let xDel = -1;
    if (k > -d) {
      const prev = prevV[k - 1 + prevOff];
      if (prev >= 0) {
        const cand = prev + 1;
        if (cand <= N && cand - k <= M) xDel = cand;
      }
    }
    let xIns = -1;
    if (k < d) {
      const prev = prevV[k + 1 + prevOff];
      if (prev >= 0 && prev <= N && prev - k <= M) xIns = prev;
    }

    const takeDel = xDel >= 0 && (xIns < 0 || xDel >= xIns);
    if (takeDel) {
      const snake = x - xDel;
      if (snake > 0) revOps.push({ type: 0, count: snake });
      revOps.push({ type: -1, count: 1 });
      x = xDel - 1;
      y = x - (k - 1);
    } else {
      const snake = x - xIns;
      if (snake > 0) revOps.push({ type: 0, count: snake });
      revOps.push({ type: 1, count: 1 });
      x = xIns;
      y = x - (k + 1);
    }
  }
  if (x > 0) revOps.push({ type: 0, count: x });

  const ops = [];
  for (let i = revOps.length - 1; i >= 0; i--) {
    const op = revOps[i];
    if (ops.length > 0 && ops[ops.length - 1].type === op.type) {
      ops[ops.length - 1].count += op.count;
    } else {
      ops.push(op);
    }
  }
  return ops;
}

export function run(input) {
  const oldLines = splitLines(input.old);
  const newLines = splitLines(input.new);
  const oldLen = oldLines.length;
  const newLen = newLines.length;

  let prefix = 0;
  const minLen = oldLen < newLen ? oldLen : newLen;
  while (prefix < minLen && oldLines[prefix] === newLines[prefix]) prefix++;

  if (prefix === oldLen && prefix === newLen) {
    return `makefun-diff/1 old=${oldLen} new=${newLen} hunks=0 deleted=0 inserted=0`;
  }

  let suffix = 0;
  while (
    oldLen - 1 - suffix >= prefix &&
    newLen - 1 - suffix >= prefix &&
    oldLines[oldLen - 1 - suffix] === newLines[newLen - 1 - suffix]
  ) {
    suffix++;
  }

  const midOldLen = oldLen - prefix - suffix;
  const midNewLen = newLen - prefix - suffix;

  const lineToId = new Map();
  let nextId = 0;
  const oldIds = new Int32Array(midOldLen);
  for (let i = 0; i < midOldLen; i++) {
    const s = oldLines[prefix + i];
    let id = lineToId.get(s);
    if (id === undefined) {
      id = nextId++;
      lineToId.set(s, id);
    }
    oldIds[i] = id;
  }
  const newIds = new Int32Array(midNewLen);
  for (let i = 0; i < midNewLen; i++) {
    const s = newLines[prefix + i];
    let id = lineToId.get(s);
    if (id === undefined) {
      id = nextId++;
      lineToId.set(s, id);
    }
    newIds[i] = id;
  }

  const midOps = myersOps(oldIds, newIds);

  const fullOps = [];
  if (prefix > 0) fullOps.push({ type: 0, count: prefix });
  for (let i = 0; i < midOps.length; i++) {
    const op = midOps[i];
    if (fullOps.length > 0 && fullOps[fullOps.length - 1].type === op.type) {
      fullOps[fullOps.length - 1].count += op.count;
    } else {
      fullOps.push(op);
    }
  }
  if (suffix > 0) {
    if (fullOps.length > 0 && fullOps[fullOps.length - 1].type === 0) {
      fullOps[fullOps.length - 1].count += suffix;
    } else {
      fullOps.push({ type: 0, count: suffix });
    }
  }

  const segments = [];
  let oi = 0;
  let ni = 0;
  let totalDel = 0;
  let totalIns = 0;
  for (let i = 0; i < fullOps.length; i++) {
    const op = fullOps[i];
    if (op.type === 0) {
      segments.push({ kept: true, oStart: oi, oCount: op.count, nStart: ni, nCount: op.count });
      oi += op.count;
      ni += op.count;
    } else {
      let delStart = oi, delCount = 0;
      let insStart = ni, insCount = 0;
      while (i < fullOps.length && fullOps[i].type !== 0) {
        if (fullOps[i].type === -1) {
          delCount += fullOps[i].count;
          oi += fullOps[i].count;
        } else {
          insCount += fullOps[i].count;
          ni += fullOps[i].count;
        }
        i++;
      }
      i--;
      totalDel += delCount;
      totalIns += insCount;
      segments.push({ kept: false, delStart, delCount, insStart, insCount });
    }
  }

  const hunks = [];
  let curHunk = null;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (!seg.kept) {
      if (curHunk === null) {
        const prev = i > 0 ? segments[i - 1] : null;
        const lead = prev ? Math.min(3, prev.oCount) : 0;
        const oStart = seg.delStart - lead;
        const nStart = seg.insStart - lead;
        curHunk = { oStart, nStart, items: [] };
        if (lead > 0) {
          curHunk.items.push({ kept: true, oStart: prev.oStart + prev.oCount - lead, count: lead });
        }
      }
      curHunk.items.push(seg);
    } else if (curHunk !== null) {
      const hasNextChange = i + 1 < segments.length;
      if (hasNextChange && seg.oCount <= 6) {
        curHunk.items.push({ kept: true, oStart: seg.oStart, count: seg.oCount });
      } else {
        const trail = Math.min(3, seg.oCount);
        if (trail > 0) {
          curHunk.items.push({ kept: true, oStart: seg.oStart, count: trail });
        }
        hunks.push(curHunk);
        curHunk = null;
      }
    }
  }
  if (curHunk !== null) hunks.push(curHunk);

  const out = [`makefun-diff/1 old=${oldLen} new=${newLen} hunks=${hunks.length} deleted=${totalDel} inserted=${totalIns}`];

  for (let h = 0; h < hunks.length; h++) {
    const hk = hunks[h];
    let ol = 0;
    let nl = 0;
    for (let j = 0; j < hk.items.length; j++) {
      const it = hk.items[j];
      if (it.kept) {
        ol += it.count;
        nl += it.count;
      } else {
        ol += it.delCount;
        nl += it.insCount;
      }
    }
    out.push(`@ ${hk.oStart + 1} ${ol} ${hk.nStart + 1} ${nl}`);
    for (let j = 0; j < hk.items.length; j++) {
      const it = hk.items[j];
      if (it.kept) {
        for (let k = 0; k < it.count; k++) {
          const line = oldLines[it.oStart + k];
          if (line.charCodeAt(line.length - 1) === 10) {
            out.push('=' + line.slice(0, -1));
          } else {
            out.push('=' + line);
            out.push('%');
          }
        }
      } else {
        for (let k = 0; k < it.delCount; k++) {
          const line = oldLines[it.delStart + k];
          if (line.charCodeAt(line.length - 1) === 10) {
            out.push('-' + line.slice(0, -1));
          } else {
            out.push('-' + line);
            out.push('%');
          }
        }
        for (let k = 0; k < it.insCount; k++) {
          const line = newLines[it.insStart + k];
          if (line.charCodeAt(line.length - 1) === 10) {
            out.push('+' + line.slice(0, -1));
          } else {
            out.push('+' + line);
            out.push('%');
          }
        }
      }
    }
  }

  return out.join('\n');
}
