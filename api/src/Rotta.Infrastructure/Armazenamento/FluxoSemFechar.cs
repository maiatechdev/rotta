namespace Rotta.Infrastructure.Armazenamento;

/// <summary>
/// Repassa a leitura para outro stream sem fechá-lo no Dispose. Quem chama o armazenamento
/// continua dono do stream (o envio de evidência lê o tamanho dele depois de gravar).
/// </summary>
internal sealed class FluxoSemFechar(Stream interno) : Stream
{
    public override bool CanRead => interno.CanRead;
    public override bool CanSeek => interno.CanSeek;
    public override bool CanWrite => false;
    public override long Length => interno.Length;

    public override long Position
    {
        get => interno.Position;
        set => interno.Position = value;
    }

    public override int Read(byte[] buffer, int offset, int count) => interno.Read(buffer, offset, count);

    public override ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken ct = default) =>
        interno.ReadAsync(buffer, ct);

    public override Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken ct) =>
        interno.ReadAsync(buffer, offset, count, ct);

    public override long Seek(long offset, SeekOrigin origin) => interno.Seek(offset, origin);
    public override void Flush() { }
    public override void SetLength(long value) => throw new NotSupportedException();
    public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();

    // Dispose e DisposeAsync da base não tocam no stream interno.
}
