-- Ajouter le proprietaire des playlists.
ALTER TABLE "EventPlaylist"
ADD COLUMN "ownerId" TEXT;

-- Les anciennes playlists sont attribuees a
-- l'organisateur de leur evenement.
UPDATE "EventPlaylist" AS playlist
SET "ownerId" = event."organizerId"
FROM "Event" AS event
WHERE playlist."eventId" = event."id";

CREATE INDEX "EventPlaylist_ownerId_idx"
ON "EventPlaylist"("ownerId");

ALTER TABLE "EventPlaylist"
ADD CONSTRAINT "EventPlaylist_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

-- Memoriser la source de lecture.
-- Conserver cet identifiant meme si la playlist
-- est supprimee pour ne pas revenir aux votes.
ALTER TABLE "MusicSession"
ADD COLUMN "sourcePlaylistId" TEXT;
