CREATE TABLE `exercises` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`category` text DEFAULT 'Gym' NOT NULL,
	`type` text DEFAULT '' NOT NULL,
	`instructions` text DEFAULT '' NOT NULL,
	`is_custom` integer DEFAULT false NOT NULL
);
