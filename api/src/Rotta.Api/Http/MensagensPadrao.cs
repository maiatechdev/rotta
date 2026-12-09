namespace Rotta.Api.Http;

/// <summary>
/// Mensagem padrão do campo <c>mensagem</c> por código HTTP, no tom da interface.
/// Casos de uso podem trocar por uma mensagem mais específica.
/// Os textos seguem os exemplos de <c>docs/api/openapi.yaml</c>.
/// </summary>
public static class MensagensPadrao
{
    public static string Para(int status) => status switch
    {
        StatusCodes.Status400BadRequest => "Confira os dados enviados e tente de novo.",
        StatusCodes.Status401Unauthorized => "Entre para continuar.",
        StatusCodes.Status403Forbidden => "Seu papel não permite esta ação.",
        StatusCodes.Status404NotFound => "Não encontramos este item ou você não tem acesso a ele.",
        StatusCodes.Status405MethodNotAllowed => "Esta ação não está disponível neste endereço.",
        StatusCodes.Status409Conflict => "Isto mudou desde que você abriu a tela. Atualize a página para ver o estado atual.",
        StatusCodes.Status413PayloadTooLarge => "Não foi possível enviar o arquivo. Ele precisa ter até 20 MB.",
        StatusCodes.Status415UnsupportedMediaType => "Não foi possível enviar o arquivo. Envie PDF, PNG, JPG, DOCX ou XLSX.",
        StatusCodes.Status422UnprocessableEntity => "Confira os campos destacados.",
        StatusCodes.Status429TooManyRequests => "Muitas tentativas seguidas. Espere um minuto e tente de novo.",
        _ when status >= 500 => "Algo deu errado do nosso lado. Tente de novo em alguns minutos.",
        _ => "Não foi possível concluir a ação. Tente de novo.",
    };
}
