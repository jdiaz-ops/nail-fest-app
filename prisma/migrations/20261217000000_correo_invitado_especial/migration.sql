-- Nail Fest 2027 event emails: the «Invitado especial» module, on or off per email. Adds one column; nothing else changes.
ALTER TABLE "EmailBroadcast" ADD COLUMN "designInvitado" BOOLEAN NOT NULL DEFAULT false;
