CREATE TABLE `domino_presence` (
	`id` text PRIMARY KEY NOT NULL,
	`room_code` text NOT NULL,
	`seat` integer NOT NULL,
	`last_seen` integer NOT NULL,
	FOREIGN KEY (`room_code`) REFERENCES `domino_rooms`(`code`) ON UPDATE no action ON DELETE cascade
);
