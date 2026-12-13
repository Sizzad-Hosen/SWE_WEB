import { API_ENDPOINTS } from "./endpoints";
import { callEndpoint } from "./client";
import {
  donationService,
  type DonationMethod,
  type DonationRecord,
} from "../features/donation/services/donationService";

export const donationApi = {
  endpoints: API_ENDPOINTS.donation,

  async listMyDonations() {
    return callEndpoint<DonationRecord[]>(
      API_ENDPOINTS.donation.mine,
      () => donationService.listMyDonations(),
      { method: "GET" },
    );
  },

  async createDonation(amountBdt: number, paymentMethod: DonationMethod) {
    return callEndpoint<DonationRecord>(
      API_ENDPOINTS.donation.create,
      () => donationService.createDonation(amountBdt, paymentMethod),
      { method: "POST", body: { amountBdt, paymentMethod } },
    );
  },
};

export type { DonationMethod, DonationRecord };
