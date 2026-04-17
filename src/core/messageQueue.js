function createMessageQueue({ handler }) {
    const userQueues = new Map();
    const runningQueues = new Set();

    function enqueue(message) {
        const userPhone = message?.from;

        if (!userPhone) {
            return;
        }

        if (!userQueues.has(userPhone)) {
            userQueues.set(userPhone, []);
        }

        userQueues.get(userPhone).push(message);

        if (!runningQueues.has(userPhone)) {
            drain(userPhone).catch(error => {
                console.error(`[Queue Error] ${userPhone}:`, error);
            });
        }
    }

    async function drain(userPhone) {
        if (runningQueues.has(userPhone)) {
            return;
        }

        runningQueues.add(userPhone);

        try {
            while ((userQueues.get(userPhone) || []).length > 0) {
                const message = userQueues.get(userPhone).shift();
                await handler(message);
            }
        } finally {
            runningQueues.delete(userPhone);

            if ((userQueues.get(userPhone) || []).length === 0) {
                userQueues.delete(userPhone);
            }
        }
    }

    return {
        enqueue
    };
}

module.exports = {
    createMessageQueue
};
