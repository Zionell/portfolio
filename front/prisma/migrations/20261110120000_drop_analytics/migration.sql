-- Аналитика удалена из проекта: счётчики заходов и журнал ошибок генерации
-- больше никто не пишет и не читает

-- DropForeignKey
ALTER TABLE "PostViewDay" DROP CONSTRAINT "PostViewDay_postId_fkey";

-- AlterTable
ALTER TABLE "Posts" DROP COLUMN "views";

-- DropTable
DROP TABLE "SiteVisitDay";

-- DropTable
DROP TABLE "PostViewDay";

-- DropTable
DROP TABLE "PostGenerationError";
