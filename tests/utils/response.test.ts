import { ErrorResponse, SuccessResponse } from '../../src/utils/response.js';

describe('response envelopes', () => {
  it('builds the success envelope', () => {
    expect(JSON.parse(JSON.stringify(new SuccessResponse(201, 'Created', { id: 'a' })))).toEqual({
      statusCode: 201,
      success: true,
      message: 'Created',
      data: { id: 'a' },
    });
  });

  it('builds the error envelope', () => {
    const body = JSON.parse(
      JSON.stringify(new ErrorResponse(404, 'Not found', 'NOT_FOUND', [], 'req-1')),
    );
    expect(body).toEqual({
      statusCode: 404,
      success: false,
      message: 'Not found',
      errorCode: 'NOT_FOUND',
      details: [],
      requestId: 'req-1',
    });
  });
});
