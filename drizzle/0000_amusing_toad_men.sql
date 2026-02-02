CREATE TABLE `ayahs` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`surah_id` int NOT NULL,
	`ayah_number` int NOT NULL,
	`text` text NOT NULL,
	`text_uthmani` text,
	`text_simple` text,
	CONSTRAINT `ayahs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `daily_tips` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`text` text NOT NULL,
	`date` date NOT NULL,
	`category` varchar(255),
	`created_at` datetime DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `daily_tips_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `hadiths` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`text` text NOT NULL,
	`category` varchar(255),
	`source` varchar(255),
	`reference` varchar(255),
	`grade` varchar(50),
	`created_at` datetime DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `hadiths_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reading_progress` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`surah_id` int NOT NULL,
	`last_read_ayah` int,
	`completed_ayahs` int,
	`read_date` datetime,
	`created_at` datetime DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `reading_progress_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `saved_ayahs` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`ayah_id` int NOT NULL,
	`created_at` datetime DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `saved_ayahs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `surahs` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`number` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`english_name` varchar(255),
	`english_name_translation` varchar(255),
	`revelation_type` varchar(50),
	`total_ayahs` int,
	CONSTRAINT `surahs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_statistics` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`total_read_ayahs` int,
	`total_saved_ayahs` int,
	`last_read_date` datetime,
	`streak_count` int,
	`longest_streak` int,
	`created_at` datetime DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `user_statistics_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`username` varchar(100) NOT NULL,
	`password` varchar(255) NOT NULL,
	`role` varchar(20) DEFAULT 'user',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_username_unique` UNIQUE(`username`)
);
