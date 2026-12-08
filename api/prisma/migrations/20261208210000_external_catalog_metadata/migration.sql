CREATE TABLE "ExternalCatalogTrack" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "artist" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "audioUrl" TEXT NOT NULL,
    "license" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExternalCatalogTrack_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "EventTrack"
ADD COLUMN "catalogTrackId" TEXT;

ALTER TABLE "PlaylistItem"
ADD COLUMN "catalogTrackId" TEXT;

ALTER TABLE "MusicSessionItem"
ADD COLUMN "catalogTrackId" TEXT;
