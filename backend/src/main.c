#define _POSIX_C_SOURCE 200809L

#include <include/net/websocket.h>

#include <signal.h>
#include <stdio.h>
#include <stdlib.h>

static volatile sig_atomic_t stop_requested;

static void request_stop(int signal_number)
{
    (void)signal_number;
    stop_requested = 1;
}

int main(void)
{
    struct sigaction action = {
        .sa_handler = request_stop,
    };

    sigemptyset(&action.sa_mask);
    
    if (sigaction(SIGINT, &action, NULL) == -1 ||
        sigaction(SIGTERM, &action, NULL) == -1) {
        perror("sigaction");
        return EXIT_FAILURE;
    }

    struct lws_context_creation_info info = {
        .iface = "127.0.0.1",
        .port = 8080,
        .protocols = websocket_protocols,
        .options = LWS_SERVER_OPTION_DISABLE_IPV6,
    };

    struct lws_context *context = lws_create_context(&info);
    if (context == NULL) {
        fprintf(stderr, "Could not start the WebSocket server\n");
        return EXIT_FAILURE;
    }

    lwsl_notice("Listening on ws://%s:%d\n", info.iface, info.port);
    int status = 0;
    while (!stop_requested && status >= 0) {
        status = lws_service(context, 0);
    }

    lws_context_destroy(context);
    return status < 0 && !stop_requested ? EXIT_FAILURE : EXIT_SUCCESS;
}
