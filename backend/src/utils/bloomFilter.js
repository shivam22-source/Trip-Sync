const crypto = require("crypto");

/**
 * Lightweight Bloom Filter (bit array + k independent hash positions).
 *
 * - `mightContain(item) === false`  => DEFINITELY NOT in the set (skip DB lookup!)
 * - `mightContain(item) === true`   => MAYBE in the set (verify against MongoDB)
 *
 * Used for practical System Design learning: fast email pre-checks before hitting DB.
 */
class BloomFilter {
  constructor(size = 8192, hashCount = 5) {
    this.size = size;
    this.hashCount = hashCount;
    this.bits = new Uint8Array(Math.ceil(size / 8));
    this.itemCount = 0;
  }

  _normalize(value) {
    return String(value ?? "").trim().toLowerCase();
  }

  _getHashes(value) {
    const normalized = this._normalize(value);
    const digest = crypto.createHash("sha256").update(normalized).digest();
    // Double hashing (Kirsch-Mitzenmacher): h_i(x) = (h1 + i * h2) mod m
    const h1 = digest.readUInt32BE(0);
    const h2 = digest.readUInt32BE(4) || 1;
    const positions = [];
    for (let i = 0; i < this.hashCount; i += 1) {
      positions.push(Math.abs((h1 + i * h2) % this.size));
    }
    return positions;
  }

  add(value) {
    const normalized = this._normalize(value);
    if (!normalized) return;
    this._getHashes(normalized).forEach((pos) => {
      const byteIndex = Math.floor(pos / 8);
      const bitMask = 1 << (pos % 8);
      this.bits[byteIndex] |= bitMask;
    });
    this.itemCount += 1;
  }

  mightContain(value) {
    const normalized = this._normalize(value);
    if (!normalized) return false;
    return this._getHashes(normalized).every((pos) => {
      const byteIndex = Math.floor(pos / 8);
      const bitMask = 1 << (pos % 8);
      return (this.bits[byteIndex] & bitMask) !== 0;
    });
  }
}

const emailBloomFilter = new BloomFilter(16384, 5);
let warmedUp = false;

async function warmEmailBloomFilter(UserModel) {
  try {
    const users = await UserModel.find({}).select("email").lean();
    users.forEach((user) => {
      if (user?.email) emailBloomFilter.add(user.email);
    });
    warmedUp = true;
    console.log(`Email Bloom filter warmed with ${users.length} user(s)`);
  } catch (err) {
    console.warn("Email Bloom filter warm-up skipped:", err?.message || err);
  }
}

function isEmailBloomWarmed() {
  return warmedUp;
}

module.exports = {
  BloomFilter,
  emailBloomFilter,
  warmEmailBloomFilter,
  isEmailBloomWarmed,
};
