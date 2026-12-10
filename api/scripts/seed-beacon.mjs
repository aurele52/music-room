import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const BEACON_EVENT_ID =
    "4d520000-0000-4000-8000-000000000042";

async function main() {
    const organizer = await prisma.user.findUnique({
        where: {
            email: "alice.seed@example.test",
        },
    });

    if (!organizer) {
        throw new Error("Beacon seed: organizer not found");
    }

    const now = Date.now();

    const data = {
        title: "Music Room Beacon",
        description: "BLE beacon demonstration event",
        location: "42 Paris",
        visibility: "PUBLIC",
        organizerId: organizer.id,
        startsAt: new Date(now - 3600000),
        endsAt: new Date(now + 7 * 86400000),
    };

    const event = await prisma.event.upsert({
        where: { id: BEACON_EVENT_ID },
        create: {
            id: BEACON_EVENT_ID,
            ...data,
        },
        update: data,
    });

    console.log("Beacon event ready:", event.id);
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
