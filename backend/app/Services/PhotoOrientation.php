<?php

namespace App\Services;

use GdImage;

// Phones often save a photo sideways and add an EXIF "Orientation" tag instead.
// Seller boxes are drawn on the upright photo, so we turn the pixels upright before cropping.
class PhotoOrientation
{
    // Reads the Orientation tag (1 to 8) from JPEG bytes. Returns 1 (no change) when there is
    // none, when the bytes are not a JPEG, or when the exif extension is not installed.
    public static function read(string $bytes): int
    {
        if (! function_exists('exif_read_data')) {
            return 1;
        }

        if ((@getimagesizefromstring($bytes)[2] ?? null) !== IMAGETYPE_JPEG) {
            return 1;
        }

        $stream = fopen('php://memory', 'r+');
        fwrite($stream, $bytes);
        rewind($stream);
        // The @ hides warnings about broken or missing EXIF data. Those are not errors for us.
        $exif = @exif_read_data($stream);
        fclose($stream);

        $orientation = is_array($exif) ? ($exif['Orientation'] ?? 1) : 1;

        return is_int($orientation) && $orientation >= 1 && $orientation <= 8 ? $orientation : 1;
    }

    // Returns the photo turned upright for the given EXIF orientation.
    // GD's imagerotate turns counter-clockwise, so a clockwise turn uses -90.
    public static function apply(GdImage $photo, int $orientation): GdImage
    {
        $upright = match ($orientation) {
            2 => self::flip($photo, IMG_FLIP_HORIZONTAL),
            3 => imagerotate($photo, 180, 0),
            4 => self::flip($photo, IMG_FLIP_VERTICAL),
            5 => self::flip(imagerotate($photo, -90, 0), IMG_FLIP_HORIZONTAL),
            6 => imagerotate($photo, -90, 0),
            7 => self::flip(imagerotate($photo, 90, 0), IMG_FLIP_HORIZONTAL),
            8 => imagerotate($photo, 90, 0),
            default => $photo,
        };

        // If GD could not turn the photo, crop the original rather than fail.
        return $upright instanceof GdImage ? $upright : $photo;
    }

    private static function flip(GdImage|false $photo, int $direction): GdImage|false
    {
        if ($photo === false) {
            return false;
        }

        imageflip($photo, $direction);

        return $photo;
    }
}
