export class ApiResponse<T> {
  success: boolean;
  data: T;
  message: string | undefined;

  constructor(data: T, message?: string) {
    this.success = true;
    this.data = data;
    this.message = message ?? undefined;
  }
}

export function ok<T>(data: T, message?: string) {
  return new ApiResponse(data, message);
}
