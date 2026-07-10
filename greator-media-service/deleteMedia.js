const { S3Client, DeleteObjectCommand } = require('@aws-sdk/client-s3');

const s3 = new S3Client({
  region: process.env.REGION,
  credentials: {
    accessKeyId: process.env.ACCESS_KEY,
    secretAccessKey: process.env.SECRET_KEY,
  },
});

const BUCKET_NAME = process.env.BUCKET_NAME;

exports.handler = async (event) => {
  try {
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const { fileKey } = body;

    if (!fileKey) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Missing fileKey" }),
      };
    }
    const fullKey = fileKey.startsWith('P320/')
    ? fileKey
    : `P320/${fileKey}`;
  
    const deleteParams = {
      Bucket: BUCKET_NAME,
      Key: fullKey,
    };

    await s3.send(new DeleteObjectCommand(deleteParams));

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "File deleted" }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Failed to delete file", error: err.message }),
    };
  }
};
