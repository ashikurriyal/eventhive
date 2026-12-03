import type { Request, Response } from "express";
import { eventService } from "./event.service.js";
import sendResponse from "../../utils/sendResponse.js";

const createEvent = async (req: Request, res: Response) => {
  // req.user is always set here because auth() runs before this controller
  const result = await eventService.createEventIntoDB(req.body, req.user!.id);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Event created successfully",
    data: result,
  });
};

const getAllEvents = async (req: Request, res: Response) => {
  const search = req.query.search as string | undefined;
  const result = await eventService.getAllEventsFromDB(search);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Events retrieved successfully",
    data: result,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
};
