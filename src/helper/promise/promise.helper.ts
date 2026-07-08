interface IMimicApiCall {
    responseTime: number;
    error?: boolean;
}

export async function mimicApiCall(options: IMimicApiCall): Promise<string> {
    const { error = false, responseTime } = options;

    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (error) {
                console.log('Mimic API responded with error.');
                return reject('Mimic API failed.');
            }

            console.log('Mimic API responded successfully.');
            resolve('Mimic API responded successfully.');
        }, responseTime);
    });
}
