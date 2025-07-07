import multer from "multer";
import path from "path";
import fs from "fs";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";

// Create uploads directories if they don't exist
const uploadsDir = path.join(process.cwd(), "uploads");
const imagesDir = path.join(uploadsDir, "images");
const documentsDir = path.join(uploadsDir, "documents");
const thumbnailsDir = path.join(uploadsDir, "thumbnails");
const avatarsDir = path.join(uploadsDir, "avatars");

[uploadsDir, imagesDir, documentsDir, thumbnailsDir, avatarsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Separate images from documents
    const isImage = file.mimetype.startsWith('image/');
    const destination = isImage ? imagesDir : documentsDir;
    cb(null, destination);
  },
  filename: (req, file, cb) => {
    // Generate unique filename using UUID
    const uniqueId = uuidv4();
    const extension = path.extname(file.originalname);
    cb(null, uniqueId + extension);
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Allow common document and image types
  const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx|txt/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only images and documents are allowed.'));
  }
};

export const uploadMiddleware = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: fileFilter,
});

// Image optimization function
export const optimizeImage = async (filePath: string): Promise<string> => {
  try {
    const extension = path.extname(filePath).toLowerCase();
    const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(extension);
    
    if (!isImage) {
      return filePath; // Return original path for non-images
    }

    const optimizedPath = filePath.replace(path.extname(filePath), '_optimized' + path.extname(filePath));
    
    await sharp(filePath)
      .resize(1920, 1080, { 
        fit: 'inside', 
        withoutEnlargement: true 
      })
      .jpeg({ 
        quality: 85,
        progressive: true 
      })
      .toFile(optimizedPath);
    
    // Generate thumbnail
    const filename = path.basename(filePath, path.extname(filePath));
    const thumbnailPath = path.join(thumbnailsDir, filename + '_thumb.jpg');
    
    await sharp(filePath)
      .resize(300, 200, { 
        fit: 'cover' 
      })
      .jpeg({ 
        quality: 80 
      })
      .toFile(thumbnailPath);
    
    // Remove original file to save space
    fs.unlinkSync(filePath);
    
    return optimizedPath;
  } catch (error) {
    console.error('Error optimizing image:', error);
    return filePath; // Return original path if optimization fails
  }
};
