import { solidColorPng } from './placeholder-photo';

describe('solidColorPng', () => {
  it('returns a PNG with a valid signature and declared size', () => {
    const png = solidColorPng(8, [10, 20, 30]);

    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    // IHDR data starts after the 8-byte signature + 4-byte length + 4-byte type.
    expect(png.readUInt32BE(16)).toBe(8);
    expect(png.readUInt32BE(20)).toBe(8);
  });
});
