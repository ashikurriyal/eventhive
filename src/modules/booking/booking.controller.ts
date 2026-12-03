import type { Request, Response } from "express";
import { bookingService } from "./booking.service.js";
import sendResponse from "../../utils/sendResponse.js";

const createBooking = async (req: Request, res: Response) => {
  const result = await bookingService.createBookingIntoDB(req.body, req.user!);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Tickets booked successfully",
    data: result,
  });
};

const getMyBookings = async (req: Request, res: Response) => {
  const result = await bookingService.getMyBookingsFromDB(req.user!.id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Bookings retrieved successfully",
    data: result,
  });
};

const cancelBooking = async (req: Request, res: Response) => {
  const result = await bookingService.cancelBookingIntoDB(
    Number(req.params.id),
    req.user!,
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Booking cancelled successfully",
    data: result,
  });
};

export const bookingController = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
