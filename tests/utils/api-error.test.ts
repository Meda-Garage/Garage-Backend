import ApiError from '../../src/utils/api-error.js';

describe('ApiError', () => {
  it('keeps status, code, message and details', () => {
    const err = new ApiError(409, 'OUT_OF_STOCK', 'Out of stock', [{ listingId: 'l1' }]);
    expect(err).toBeInstanceOf(Error);
    expect(err).toMatchObject({
      name: 'ApiError',
      statusCode: 409,
      errorCode: 'OUT_OF_STOCK',
      message: 'Out of stock',
      details: [{ listingId: 'l1' }],
    });
  });

  it('defaults details to an empty list and keeps the cause', () => {
    const cause = new Error('root');
    const err = new ApiError(401, 'UNAUTHENTICATED', 'No token', undefined, { cause });
    expect(err.details).toEqual([]);
    expect(err.cause).toBe(cause);
  });
});
