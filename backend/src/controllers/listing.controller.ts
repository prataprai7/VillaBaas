import { z } from "zod";
import { ListingDraftDTO, ListingNoteDTO } from "../dtos/villa-details.dto";
import { ListingService } from "../services/listing.service";
import { forHost, read } from "./host.controller";

const listingService = new ListingService();

/** For anyone who is logged in, because the first villa makes somebody a host. */
export const listingController = {
    list: forHost("Villas fetched", (owner) => listingService.list(owner)),
    create: forHost("Villa started", (owner) => listingService.create(owner)),
    save: forHost("Villa saved", (owner, { params, body }) => listingService.save(owner, params.id, read(ListingDraftDTO, body))),
    addPhoto: forHost("Photo saved", (owner, { params, file }) => listingService.addPhoto(owner, params.id, file?.buffer)),
    send: forHost("Villa sent", (owner, { params }) => listingService.send(owner, params.id)),
    takeBack: forHost("Villa taken back", (owner, { params }) => listingService.takeBack(owner, params.id)),
    remove: forHost("Villa removed", (owner, { params }) => listingService.remove(owner, params.id)),
};

// The version the team looked at, so that nobody approves something else.
const Seen = z.object({ sentAt: z.coerce.date({ error: "Load the page again" }) });

export const adminListingController = {
    list: forHost("Villas fetched", () => listingService.listSent()),
    approve: forHost("Villa approved", (_, { params, body }) => listingService.approve(params.id, read(Seen, body).sentAt)),
    askForChanges: forHost("Host asked for changes", (_, { params, body }) =>
        listingService.askForChanges(params.id, read(Seen, body).sentAt, read(ListingNoteDTO, body).note)
    ),
};
