import "@azure/functions-extensions-blob";
import { app, InvocationContext, input } from "@azure/functions";
import { StorageBlobClient } from "@azure/functions-extensions-blob";

const processedInput = input.storageBlob({
    path:"processed-items",
    connection:'AzureWebJobsStorage',
    sdkBinding:true
})
export async function eventGridBlobTrigger(blob: Buffer, context: InvocationContext): Promise<void> {
    const blobName = context.triggerMetadata?.name as string;
    const processedName = `processed-${blobName}`;
    const blobFileSize = blob.byteLength
    context.log(`Storage blob function processed blob "${blobName}" with size ${blobFileSize} bytes`);
    const destinationStorageBlobClient = context.extraInputs.get(processedInput) as StorageBlobClient
    if(!destinationStorageBlobClient) {
        throw new Error (" Destination storage blob is not available")
    }
    const destinationBlobClient = destinationStorageBlobClient.containerClient.getBlobClient(processedName)
    const blobAlreadyExists = await destinationBlobClient.exists();
    if(blobAlreadyExists){
        context.log(`Blob ${processedName} already exists, skipping upload`)
        return
    }

    const destinationBlockBlobClient = destinationStorageBlobClient.containerClient.getBlockBlobClient(processedName)
    await destinationBlockBlobClient.uploadData(blob)

    context.log("Item uploaded successfully")
}

app.storageBlob('eventGridBlobTrigger', {
    path: 'unprocessed-items/{name}',
    source: 'EventGrid',
    connection: 'AzureWebJobsStorage',
    handler: eventGridBlobTrigger,
    extraInputs:[processedInput]
});

