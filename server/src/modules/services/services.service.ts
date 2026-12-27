
import Service from '../../models/service.js';
import type {
  CreateServiceInput,
  UpdateServiceInput,
} from './services.schema.js';

export const createService = async (
  input: CreateServiceInput,
  adminId: string
) => {
  const service = await Service.create({
    name: input.name,
    description: input.description,
    durationMins: input.durationMins,
    createdBy: adminId,
  });

  return service;
};


export const getAllServices = async () => {
  const services = await Service.find({
    isActive: true,
  }).sort({ createdAt: -1 });

  return services;
};


export const updateService = async (
  serviceId: string,
  input: UpdateServiceInput
) => {
  const service = await Service.findByIdAndUpdate(
    serviceId,
    {
      $set: input,
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!service) {
    throw new Error('Service not found');
  }

  return service;
};


